import { NextResponse } from "next/server";
import {
  authenticateCredentials,
  createSessionToken,
  setSessionCookie,
} from "@/lib/auth";

export const dynamic = "force-dynamic";

const WINDOW_MS = 10 * 60 * 1000;
const MAX_ATTEMPTS = 10;
const attempts = new Map<string, { count: number; resetAt: number }>();

function checkLimit(key: string): boolean {
  const now = Date.now();
  const entry = attempts.get(key);
  if (!entry || entry.resetAt <= now) return true;
  return entry.count < MAX_ATTEMPTS;
}

function recordFailure(key: string): void {
  const now = Date.now();
  const entry = attempts.get(key);
  if (!entry || entry.resetAt <= now) {
    attempts.set(key, { count: 1, resetAt: now + WINDOW_MS });
  } else {
    entry.count += 1;
  }
}

export async function POST(request: Request) {
  let body: Record<string, unknown> = {};
  try {
    const parsed: unknown = await request.json();
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
      body = parsed as Record<string, unknown>;
    }
  } catch {
    return NextResponse.json(
      { error: "অনুরোধটি সঠিক নয়।" },
      { status: 400 },
    );
  }

  const email = typeof body.email === "string" ? body.email.trim() : "";
  const password = typeof body.password === "string" ? body.password : "";
  if (!email || !password) {
    return NextResponse.json(
      { error: "ইমেইল ও পাসওয়ার্ড দিন।" },
      { status: 400 },
    );
  }

  const forwarded = request.headers.get("x-forwarded-for") ?? "";
  const ip = forwarded.split(",")[0]?.trim() || "local";
  const key = `${ip}:${email.toLowerCase()}`;

  if (!checkLimit(key)) {
    return NextResponse.json(
      { error: "অনেকবার ভুল চেষ্টা হয়েছে। কিছুক্ষণ পর আবার চেষ্টা করুন।" },
      { status: 429 },
    );
  }

  try {
    const user = await authenticateCredentials(email, password);
    if (!user) {
      recordFailure(key);
      return NextResponse.json(
        { error: "ইমেইল বা পাসওয়ার্ড সঠিক নয়।" },
        { status: 401 },
      );
    }

    attempts.delete(key);
    const token = await createSessionToken(user);
    await setSessionCookie(token);
    return NextResponse.json({ ok: true, user });
  } catch (error) {
    console.error("Login failed:", error);
    return NextResponse.json(
      { error: "লগইন করা যায়নি। কিছুক্ষণ পর আবার চেষ্টা করুন।" },
      { status: 500 },
    );
  }
}
