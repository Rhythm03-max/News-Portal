import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import {
  ArticleWriteError,
  updateArticleFromBody,
} from "@/lib/article-write";
import { errorResponse, readJsonBody } from "@/lib/http";

export const dynamic = "force-dynamic";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const user = await getCurrentUser();
  if (!user) return errorResponse("লগইন করা প্রয়োজন।", 401);

  const { id: rawId } = await params;
  if (!/^\d+$/.test(rawId)) return errorResponse("সংবাদের আইডি সঠিক নয়।", 400);
  const id = Number(rawId);

  const body = await readJsonBody(request);
  if (Object.keys(body).length === 0) {
    return errorResponse("অনুরোধের তথ্য সঠিক নয়।", 400);
  }

  try {
    const article = await updateArticleFromBody(user, id, body);
    return NextResponse.json({ ok: true, article });
  } catch (error) {
    if (error instanceof ArticleWriteError) {
      return errorResponse(error.message, error.status);
    }
    console.error("Update article failed:", error);
    return errorResponse("সংবাদ সংরক্ষণ করা যায়নি। আবার চেষ্টা করুন।", 500);
  }
}
