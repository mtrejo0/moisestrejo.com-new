import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { likeComment } from "../../../../../lib/commentsDb";
import { clientIp, readVisitor, withVisitorCookie } from "../../../../../lib/guestbookVisitor";

export async function PUT(request, { params }) {
  const visitor = readVisitor(request);

  try {
    const result = await likeComment(params.id, visitor.visitorId, clientIp(request));

    if (result.status === "missing") {
      return withVisitorCookie(
        NextResponse.json({ error: "Comment not found" }, { status: 404 }),
        visitor,
      );
    }

    if (result.status === "limited") {
      return withVisitorCookie(
        NextResponse.json({ error: "You already liked this comment." }, { status: 429 }),
        visitor,
      );
    }

    revalidatePath("/");

    return withVisitorCookie(NextResponse.json(result.comment, { status: 200 }), visitor);
  } catch (error) {
    console.error("Error updating likes:", error);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 },
    );
  }
}
