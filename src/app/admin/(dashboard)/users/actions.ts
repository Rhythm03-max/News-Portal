"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { hashPassword, requireAdmin } from "@/lib/auth";
import { one, query } from "@/lib/db";
import type { Role } from "@/lib/types";

const ROLES: Role[] = ["ADMIN", "EDITOR", "REPORTER"];
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function readText(form: FormData, key: string, max: number): string {
  const raw = form.get(key);
  return typeof raw === "string" ? raw.trim().slice(0, max) : "";
}

function readRole(form: FormData, key: string, fallback: Role): Role {
  const raw = readText(form, key, 20).toUpperCase() as Role;
  return ROLES.includes(raw) ? raw : fallback;
}

function readBool(form: FormData, key: string, fallback: boolean): boolean {
  const raw = form.get(key);
  if (raw === null) return fallback;
  return raw === "on" || raw === "true" || raw === "1";
}

function finish(kind: "ok" | "error", message: string): never {
  redirect(`/admin/users?${kind}=${encodeURIComponent(message)}`);
}

function validateEmail(raw: string): string {
  const email = raw.toLowerCase();
  if (!EMAIL_PATTERN.test(email) || email.length > 160) {
    finish("error", "সঠিক ইমেইল ঠিকানা দিন।");
  }
  return email;
}

export async function createUserAction(form: FormData): Promise<void> {
  await requireAdmin();

  const name = readText(form, "name", 100);
  if (name.length < 2) {
    finish("error", "ব্যবহারকারীর নাম লিখুন (কমপক্ষে ২ অক্ষর)।");
  }
  const email = validateEmail(readText(form, "email", 160));
  const role = readRole(form, "role", "REPORTER");
  const password = typeof form.get("password") === "string"
    ? String(form.get("password"))
    : "";
  if (password.length < 8) {
    finish("error", "পাসওয়ার্ড কমপক্ষে ৮ অক্ষরের হতে হবে।");
  }
  const bioRaw = readText(form, "bio", 500);
  const isActive = readBool(form, "isActive", false);

  const existing = await one<{ id: number }>(
    `SELECT id FROM users WHERE LOWER(email) = LOWER($1) LIMIT 1`,
    [email],
  );
  if (existing) {
    finish("error", "এই ইমেইল দিয়ে ইতিমধ্যে একটি অ্যাকাউন্ট রয়েছে।");
  }

  try {
    const passwordHash = await hashPassword(password);
    await query(
      `INSERT INTO users (name, email, password_hash, role, bio, is_active)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [name, email, passwordHash, role, bioRaw || null, isActive],
    );
  } catch (error) {
    console.error("Create user failed:", error);
    finish("error", "ব্যবহারকারী তৈরি করা যায়নি। আবার চেষ্টা করুন।");
  }

  revalidatePath("/admin/users");
  finish("ok", `“${name}” ব্যবহারকারী তৈরি করা হয়েছে।`);
}

export async function updateUserAction(form: FormData): Promise<void> {
  const actor = await requireAdmin();

  const rawId = readText(form, "id", 20);
  if (!/^\d+$/.test(rawId)) finish("error", "ব্যবহারকারীর আইডি সঠিক নয়।");
  const id = Number(rawId);

  const existing = await one<{
    id: number;
    name: string;
    role: Role;
    isActive: boolean;
  }>(
    `SELECT id, name, role, is_active AS "isActive"
     FROM users WHERE id = $1 LIMIT 1`,
    [id],
  );
  if (!existing) finish("error", "ব্যবহারকারীকে পাওয়া যায়নি।");

  const name = readText(form, "name", 100);
  if (name.length < 2) {
    finish("error", "ব্যবহারকারীর নাম লিখুন (কমপক্ষে ২ অক্ষর)।");
  }
  const email = validateEmail(readText(form, "email", 160));
  const role = readRole(form, "role", existing.role);
  const bioRaw = readText(form, "bio", 500);
  const isSelf = id === actor.id;
  const isActive = readBool(
    form,
    "isActive",
    isSelf ? existing.isActive : false,
  );
  const password = typeof form.get("password") === "string"
    ? String(form.get("password"))
    : "";

  if (password.length > 0 && password.length < 8) {
    finish("error", "নতুন পাসওয়ার্ড কমপক্ষে ৮ অক্ষরের হতে হবে।");
  }

  if (id === actor.id && (role !== "ADMIN" || !isActive)) {
    finish("error", "নিজের অ্যাডমিন ভূমিকা বা সক্রিয় অবস্থা পরিবর্তন করা যাবে না।");
  }

  const emailTaken = await one<{ id: number }>(
    `SELECT id FROM users WHERE LOWER(email) = LOWER($1) AND id <> $2 LIMIT 1`,
    [email, id],
  );
  if (emailTaken) {
    finish("error", "এই ইমেইল অন্য একটি অ্যাকাউন্টে ব্যবহৃত হচ্ছে।");
  }

  if (existing.role === "ADMIN" && existing.isActive) {
    const removingAdmin = role !== "ADMIN" || !isActive;
    if (removingAdmin) {
      const otherAdmins = await one<{ count: number }>(
        `SELECT COUNT(*)::int AS count
         FROM users
         WHERE role = 'ADMIN' AND is_active = TRUE AND id <> $1`,
        [id],
      );
      if ((otherAdmins?.count ?? 0) === 0) {
        finish("error", "অন্তত একজন সক্রিয় অ্যাডমিন থাকতে হবে।");
      }
    }
  }

  try {
    if (password.length > 0) {
      const passwordHash = await hashPassword(password);
      await query(
        `UPDATE users SET
           name = $1,
           email = $2,
           role = $3,
           bio = $4,
           is_active = $5,
           password_hash = $6,
           updated_at = NOW()
         WHERE id = $7`,
        [name, email, role, bioRaw || null, isActive, passwordHash, id],
      );
    } else {
      await query(
        `UPDATE users SET
           name = $1,
           email = $2,
           role = $3,
           bio = $4,
           is_active = $5,
           updated_at = NOW()
         WHERE id = $6`,
        [name, email, role, bioRaw || null, isActive, id],
      );
    }
  } catch (error) {
    console.error("Update user failed:", error);
    finish("error", "ব্যবহারকারীর তথ্য হালনাগাদ করা যায়নি। আবার চেষ্টা করুন।");
  }

  revalidatePath("/admin/users");
  finish("ok", `“${name}” ব্যবহারকারীর তথ্য হালনাগাদ করা হয়েছে।`);
}
