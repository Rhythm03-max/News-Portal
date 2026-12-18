import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import {
  ArticleWriteError,
  createArticleFromBody,
} from "@/lib/article-write";
import { errorResponse, readJsonBody } from "@/lib/http";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) return errorResponse("লগইন করা প্রয়োজন।", 401);

  const body = await readJsonBody(request);
  if (Object.keys(body).length === 0) {
    return errorResponse("অনুরোধের তথ্য সঠিক নয়।", 400);
  }

  try {
    const article = await createArticleFromBody(user, body);
    return NextResponse.json({ ok: true, article }, { status: 201 });
  } catch (error) {
    if (error instanceof ArticleWriteError) {
      return errorResponse(error.message, error.status);
    }
    console.error("Create article failed:", error);
    return errorResponse("সংবাদ সংরক্ষণ করা যায়নি। আবার চেষ্টা করুন।", 500);
  }
}
