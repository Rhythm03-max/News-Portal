import { NextResponse } from "next/server";
import { incrementArticleViews } from "@/lib/articles";

export const dynamic = "force-dynamic";

export async function POST(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id: rawId } = await params;
  if (!/^\d+$/.test(rawId)) {
    return NextResponse.json({ error: "Invalid article id" }, { status: 400 });
  }
  try {
    await incrementArticleViews(Number(rawId));
  } catch (error) {
    console.error("View increment failed:", error);
  }
  return NextResponse.json({ ok: true });
}
