import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { COMMENT_LIMIT, createComment, listComments, recentCommentCount } from "../../../lib/commentsDb";
import { clientIp, readVisitor, withVisitorCookie } from "../../../lib/guestbookVisitor";

// List of words to filter out
const badWords = [
  "fuck",
  "shit",
  "bitch",
  "nigger",
  "ass",
  "asshole",
  "bastard",
  "cunt",
  "damn",
  "dick",
  "douche",
  "fag",
  "faggot",
  "piss",
  "pussy",
  "slut",
  "whore",
  "cock",
  "retard",
  "",
]; // Add your list of bad words here

// Helper function to filter bad words
const filterBadWords = (text) => {
  let filteredText = text;
  badWords.forEach((word) => {
    const regex = new RegExp(word, "gi");
    filteredText = filteredText.replace(regex, "*".repeat(word.length));
  });
  return filteredText;
};

export async function GET(request) {
  const visitor = readVisitor(request);

  try {
    const comments = await listComments(visitor.visitorId, clientIp(request));

    revalidatePath("/");

    return withVisitorCookie(NextResponse.json(comments), visitor);
  } catch (error) {
    console.error("Error fetching comments:", error);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 },
    );
  }
}

export async function POST(request) {
  const visitor = readVisitor(request);
  const ip = clientIp(request);

  try {
    const { name, comment } = await request.json();

    if (!name?.trim() || !comment?.trim()) {
      return withVisitorCookie(
        NextResponse.json(
          { error: "Name and comment are required" },
          { status: 400 },
        ),
        visitor,
      );
    }

    const recent = await recentCommentCount(visitor.visitorId, ip);
    if (recent >= COMMENT_LIMIT) {
      return withVisitorCookie(
        NextResponse.json(
          { error: "You can post 3 comments an hour. Try again later." },
          { status: 429 },
        ),
        visitor,
      );
    }

    // Filter bad words from name and comment
    const filteredName = filterBadWords(name);
    const filteredComment = filterBadWords(comment);

    const newComment = await createComment({
      id: crypto.randomUUID(),
      name: filteredName.trim(),
      comment: filteredComment.trim(),
      timestamp: new Date().toISOString(),
      visitorId: visitor.visitorId,
      ip,
    });

    revalidatePath("/");

    return withVisitorCookie(NextResponse.json(newComment, { status: 201 }), visitor);
  } catch (error) {
    console.error("Error creating comment:", error);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 },
    );
  }
}
