import { neon } from "@neondatabase/serverless";

let sqlClient;
let schemaReady;

function getSql() {
  if (!process.env.DATABASE_URL) {
    throw new Error("DATABASE_URL is not set");
  }
  if (!sqlClient) {
    sqlClient = neon(process.env.DATABASE_URL);
  }
  return sqlClient;
}

export async function ensureCommentsTable() {
  if (!schemaReady) {
    const sql = getSql();
    schemaReady = sql`
      CREATE TABLE IF NOT EXISTS comments (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL CHECK (btrim(name) <> ''),
        comment TEXT NOT NULL,
        timestamp TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        likes INTEGER NOT NULL DEFAULT 0
      )
    `.then(() => sql`
      CREATE INDEX IF NOT EXISTS comments_timestamp_idx
      ON comments (timestamp DESC)
    `).then(async () => {
      const existing = await sql`
        SELECT 1
        FROM pg_constraint
        WHERE conname = 'comments_name_not_blank'
      `;
      if (existing.length === 0) {
        await sql`
          ALTER TABLE comments
          ADD CONSTRAINT comments_name_not_blank
          CHECK (btrim(name) <> '')
        `;
      }
    }).then(() => sql`
      CREATE TABLE IF NOT EXISTS comment_likes (
        comment_id TEXT NOT NULL REFERENCES comments(id) ON DELETE CASCADE,
        visitor_id TEXT NOT NULL,
        ip TEXT NOT NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        PRIMARY KEY (comment_id, visitor_id)
      )
    `).then(() => sql`
      CREATE UNIQUE INDEX IF NOT EXISTS comment_likes_comment_ip_idx
      ON comment_likes (comment_id, ip)
    `).then(() => sql`
      CREATE TABLE IF NOT EXISTS comment_rate_events (
        id TEXT PRIMARY KEY,
        visitor_id TEXT NOT NULL,
        ip TEXT NOT NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `).then(() => sql`
      CREATE INDEX IF NOT EXISTS comment_rate_events_visitor_idx
      ON comment_rate_events (visitor_id, created_at DESC)
    `).then(() => sql`
      CREATE INDEX IF NOT EXISTS comment_rate_events_ip_idx
      ON comment_rate_events (ip, created_at DESC)
    `);
  }
  await schemaReady;
}

export const COMMENT_LIMIT = 3;

export function toComment(row, liked = false) {
  return {
    _id: row.id,
    name: row.name,
    comment: row.comment,
    timestamp: new Date(row.timestamp).toISOString(),
    likes: row.likes ?? 0,
    liked,
    __v: 0,
  };
}

function limitKey(ip, visitorId) {
  return ip || visitorId;
}

export async function listComments(visitorId, ip) {
  await ensureCommentsTable();
  const sql = getSql();
  const rows = await sql`
    SELECT id, name, comment, timestamp, likes
    FROM comments
    ORDER BY timestamp DESC
  `;
  const likedRows = await sql`
    SELECT comment_id
    FROM comment_likes
    WHERE visitor_id = ${visitorId}
       OR ip = ${limitKey(ip, visitorId)}
  `;
  const likedIds = new Set(likedRows.map((row) => row.comment_id));
  return rows.map((row) => toComment(row, likedIds.has(row.id)));
}

export async function recentCommentCount(visitorId, ip) {
  await ensureCommentsTable();
  const sql = getSql();
  const rows = await sql`
    SELECT COUNT(*)::int AS count
    FROM comment_rate_events
    WHERE created_at > NOW() - INTERVAL '1 hour'
      AND (
        visitor_id = ${visitorId}
        OR ip = ${limitKey(ip, visitorId)}
      )
  `;
  return rows[0]?.count ?? 0;
}

export async function createComment({ id, name, comment, timestamp, likes = 0, visitorId, ip }) {
  await ensureCommentsTable();
  const sql = getSql();
  const [inserted] = await sql.transaction([
    sql`
      INSERT INTO comments (id, name, comment, timestamp, likes)
      VALUES (${id}, ${name}, ${comment}, ${timestamp}, ${likes})
      RETURNING id, name, comment, timestamp, likes
    `,
    sql`
      INSERT INTO comment_rate_events (id, visitor_id, ip)
      VALUES (${id}, ${visitorId}, ${limitKey(ip, visitorId)})
    `,
  ]);
  return toComment(inserted[0]);
}

export async function likeComment(id, visitorId, ip) {
  await ensureCommentsTable();
  const sql = getSql();
  const key = limitKey(ip, visitorId);

  const found = await sql`
    SELECT id
    FROM comments
    WHERE id = ${id}
  `;
  if (found.length === 0) {
    return { status: "missing" };
  }

  const existing = await sql`
    SELECT 1
    FROM comment_likes
    WHERE comment_id = ${id}
      AND (visitor_id = ${visitorId} OR ip = ${key})
    LIMIT 1
  `;
  if (existing.length > 0) {
    return { status: "limited" };
  }

  try {
    const [, updated] = await sql.transaction([
      sql`
        INSERT INTO comment_likes (comment_id, visitor_id, ip)
        VALUES (${id}, ${visitorId}, ${key})
      `,
      sql`
        UPDATE comments
        SET likes = likes + 1
        WHERE id = ${id}
        RETURNING id, name, comment, timestamp, likes
      `,
    ]);
    return { status: "ok", comment: toComment(updated[0], true) };
  } catch (error) {
    if (error?.code === "23505") {
      return { status: "limited" };
    }
    throw error;
  }
}
