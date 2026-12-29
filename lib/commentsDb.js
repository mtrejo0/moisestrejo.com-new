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
    });
  }
  await schemaReady;
}

export function toComment(row) {
  return {
    _id: row.id,
    name: row.name,
    comment: row.comment,
    timestamp: new Date(row.timestamp).toISOString(),
    likes: row.likes ?? 0,
    __v: 0,
  };
}

export async function listComments() {
  await ensureCommentsTable();
  const sql = getSql();
  const rows = await sql`
    SELECT id, name, comment, timestamp, likes
    FROM comments
    ORDER BY timestamp DESC
  `;
  return rows.map(toComment);
}

export async function createComment({ id, name, comment, timestamp, likes = 0 }) {
  await ensureCommentsTable();
  const sql = getSql();
  const rows = await sql`
    INSERT INTO comments (id, name, comment, timestamp, likes)
    VALUES (${id}, ${name}, ${comment}, ${timestamp}, ${likes})
    RETURNING id, name, comment, timestamp, likes
  `;
  return toComment(rows[0]);
}

export async function likeComment(id) {
  await ensureCommentsTable();
  const sql = getSql();
  const rows = await sql`
    UPDATE comments
    SET likes = likes + 1
    WHERE id = ${id}
    RETURNING id, name, comment, timestamp, likes
  `;
  return rows[0] ? toComment(rows[0]) : null;
}
