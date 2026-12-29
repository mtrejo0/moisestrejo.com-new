import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { likeComment } from "../../../../../lib/commentsDb";

export async function PUT(request, { params }) {
  try {
    const comment = await likeComment(params.id);

    if (!comment) {
      return NextResponse.json({ error: "Comment not found" }, { status: 404 });
    }

    revalidatePath("/");

    return NextResponse.json(comment, { status: 200 });
  } catch (error) {
    console.error("Error updating likes:", error);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 },
    );
  }
}
