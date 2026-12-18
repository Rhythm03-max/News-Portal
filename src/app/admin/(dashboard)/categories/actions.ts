"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { one, query } from "@/lib/db";
import { makeSlug } from "@/lib/slug";

const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

function readText(form: FormData, key: string, max: number): string {
  const raw = form.get(key);
  return typeof raw === "string" ? raw.trim().slice(0, max) : "";
}

function readNullableText(
  form: FormData,
  key: string,
  max: number,
): string | null {
  const value = readText(form, key, max);
  return value.length > 0 ? value : null;
}

function readInt(form: FormData, key: string, fallback: number): number {
  const raw = form.get(key);
  if (typeof raw !== "string" || raw.trim() === "") return fallback;
  const parsed = Number.parseInt(raw, 10);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function readBool(form: FormData, key: string, fallback: boolean): boolean {
  const raw = form.get(key);
  if (raw === null) return fallback;
  return raw === "on" || raw === "true" || raw === "1";
}

function finish(kind: "ok" | "error", message: string): never {
  redirect(`/admin/categories?${kind}=${encodeURIComponent(message)}`);
}

async function requireEditorial(): Promise<void> {
  const user = await requireUser();
  if (user.role === "REPORTER") redirect("/admin");
}

function normalizeSlug(raw: string): string {
  return raw
    .toLowerCase()
    .trim()
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");
}

async function uniqueSlug(
  base: string,
  excludeId: number | null,
): Promise<string> {
  let candidate = base;
  for (let attempt = 2; attempt < 20; attempt += 1) {
    const existing = await one<{ id: number }>(
      `SELECT id FROM categories WHERE slug = $1 LIMIT 1`,
      [candidate],
    );
    if (!existing || existing.id === excludeId) return candidate;
    candidate = `${base}-${attempt}`;
  }
  return `${base}-${Date.now().toString(36)}`;
}

async function resolveParent(
  raw: string,
  currentId: number | null,
): Promise<number | null> {
  if (!raw) return null;
  if (!/^\d+$/.test(raw)) {
    finish("error", "মূল বিভাগ সঠিক নয়।");
  }
  const parentId = Number(raw);

  if (currentId !== null && parentId === currentId) {
    finish("error", "একটি বিভাগকে তার নিজের অধীনে রাখা যাবে না।");
  }

  const parent = await one<{ id: number; parentId: number | null }>(
    `SELECT id, parent_id AS "parentId" FROM categories WHERE id = $1 LIMIT 1`,
    [parentId],
  );
  if (!parent) {
    finish("error", "নির্বাচিত মূল বিভাগ পাওয়া যায়নি।");
  }
  if (parent.parentId !== null) {
    finish("error", "শুধু দুই স্তরের বিভাগ তৈরি করা যায়।");
  }

  if (currentId !== null) {
    const children = await one<{ count: number }>(
      `SELECT COUNT(*)::int AS count FROM categories WHERE parent_id = $1`,
      [currentId],
    );
    if ((children?.count ?? 0) > 0) {
      finish(
        "error",
        "এই বিভাগের অধীনে উপবিভাগ রয়েছে, তাই এটিকে অন্য বিভাগের অধীনে রাখা যাবে না।",
      );
    }
  }

  return parentId;
}

function revalidateCategories(): void {
  revalidatePath("/admin/categories");
  revalidatePath("/", "layout");
}

export async function createCategoryAction(form: FormData): Promise<void> {
  await requireEditorial();

  const name = readText(form, "name", 80);
  if (name.length < 2) {
    finish("error", "বিভাগের নাম লিখুন (কমপক্ষে ২ অক্ষর)।");
  }

  const rawSlug = normalizeSlug(readText(form, "slug", 90));
  if (rawSlug && !SLUG_PATTERN.test(rawSlug)) {
    finish(
      "error",
      "স্লাগে শুধু ইংরেজি ছোট হাতের অক্ষর, সংখ্যা ও হাইফেন ব্যবহার করুন।",
    );
  }

  const parentId = await resolveParent(readText(form, "parentId", 20), null);
  const slug = await uniqueSlug(rawSlug || makeSlug(name), null);

  try {
    await query(
      `INSERT INTO categories
         (name, slug, parent_id, description, display_order, show_in_menu, is_active)
       VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [
        name,
        slug,
        parentId,
        readNullableText(form, "description", 300),
        readInt(form, "displayOrder", 0),
        readBool(form, "showInMenu", false),
        readBool(form, "isActive", false),
      ],
    );
  } catch (error) {
    console.error("Create category failed:", error);
    finish("error", "বিভাগ যোগ করা যায়নি। আবার চেষ্টা করুন।");
  }

  revalidateCategories();
  finish("ok", `“${name}” বিভাগটি যোগ করা হয়েছে।`);
}

export async function updateCategoryAction(form: FormData): Promise<void> {
  await requireEditorial();

  const rawId = readText(form, "id", 20);
  if (!/^\d+$/.test(rawId)) finish("error", "বিভাগের আইডি সঠিক নয়।");
  const id = Number(rawId);

  const existing = await one<{ id: number; name: string }>(
    `SELECT id, name FROM categories WHERE id = $1 LIMIT 1`,
    [id],
  );
  if (!existing) finish("error", "বিভাগটি পাওয়া যায়নি।");

  const name = readText(form, "name", 80);
  if (name.length < 2) {
    finish("error", "বিভাগের নাম লিখুন (কমপক্ষে ২ অক্ষর)।");
  }

  const rawSlug = normalizeSlug(readText(form, "slug", 90));
  if (rawSlug && !SLUG_PATTERN.test(rawSlug)) {
    finish(
      "error",
      "স্লাগে শুধু ইংরেজি ছোট হাতের অক্ষর, সংখ্যা ও হাইফেন ব্যবহার করুন।",
    );
  }

  const parentId = await resolveParent(readText(form, "parentId", 20), id);
  const slug = await uniqueSlug(rawSlug || makeSlug(name), id);

  try {
    await query(
      `UPDATE categories SET
         name = $1,
         slug = $2,
         parent_id = $3,
         description = $4,
         display_order = $5,
         show_in_menu = $6,
         is_active = $7
       WHERE id = $8`,
      [
        name,
        slug,
        parentId,
        readNullableText(form, "description", 300),
        readInt(form, "displayOrder", 0),
        readBool(form, "showInMenu", false),
        readBool(form, "isActive", false),
        id,
      ],
    );
  } catch (error) {
    console.error("Update category failed:", error);
    finish("error", "বিভাগ হালনাগাদ করা যায়নি। আবার চেষ্টা করুন।");
  }

  revalidateCategories();
  finish("ok", `“${name}” বিভাগটি হালনাগাদ করা হয়েছে।`);
}

export async function deleteCategoryAction(form: FormData): Promise<void> {
  await requireEditorial();

  const rawId = readText(form, "id", 20);
  if (!/^\d+$/.test(rawId)) finish("error", "বিভাগের আইডি সঠিক নয়।");
  const id = Number(rawId);

  const existing = await one<{ id: number; name: string }>(
    `SELECT id, name FROM categories WHERE id = $1 LIMIT 1`,
    [id],
  );
  if (!existing) finish("error", "বিভাগটি পাওয়া যায়নি।");

  const counts = await one<{ children: number; articles: number }>(
    `SELECT
       (SELECT COUNT(*)::int FROM categories WHERE parent_id = $1) AS children,
       (SELECT COUNT(*)::int FROM articles WHERE category_id = $1) AS articles`,
    [id],
  );
  if ((counts?.children ?? 0) > 0) {
    finish("error", "এই বিভাগের উপবিভাগ রয়েছে, আগে সেগুলো সরান।");
  }
  if ((counts?.articles ?? 0) > 0) {
    finish("error", "এই বিভাগে সংবাদ রয়েছে, তাই মুছে ফেলা যাবে না।");
  }

  try {
    await query(`DELETE FROM categories WHERE id = $1`, [id]);
  } catch (error) {
    console.error("Delete category failed:", error);
    finish("error", "বিভাগ মুছে ফেলা যায়নি। আবার চেষ্টা করুন।");
  }

  revalidateCategories();
  finish("ok", `“${existing.name}” বিভাগটি মুছে ফেলা হয়েছে।`);
}
