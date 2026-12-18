import { randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";
import sharp from "sharp";
import { getCurrentUser } from "@/lib/auth";
import { one } from "@/lib/db";
import { errorResponse } from "@/lib/http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_SIZE = 6 * 1024 * 1024;
const ALLOWED_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/avif",
  "image/gif",
]);

function formString(form: FormData, key: string, max: number): string | null {
  const value = form.get(key);
  if (typeof value !== "string") return null;
  const trimmed = value.trim().slice(0, max);
  return trimmed.length > 0 ? trimmed : null;
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) return errorResponse("লগইন করা প্রয়োজন।", 401);

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return errorResponse("ফাইল আপলোডের অনুরোধ সঠিক নয়।", 400);
  }

  const file = form.get("file");
  if (!(file instanceof File)) {
    return errorResponse("ছবি নির্বাচন করুন।", 400);
  }
  if (file.size === 0) {
    return errorResponse("নির্বাচিত ফাইলটি খালি।", 400);
  }
  if (file.size > MAX_SIZE) {
    return errorResponse("ছবির আকার সর্বোচ্চ ৬ মেগাবাইট হতে পারে।", 413);
  }
  if (!ALLOWED_TYPES.has(file.type)) {
    return errorResponse(
      "শুধু JPG, PNG, WebP, AVIF বা GIF ছবি আপলোড করা যাবে।",
      415,
    );
  }

  try {
    const input = Buffer.from(await file.arrayBuffer());
    const { data, info } = await sharp(input, { failOn: "error" })
      .rotate()
      .resize({
        width: 1600,
        height: 1600,
        fit: "inside",
        withoutEnlargement: true,
      })
      .webp({ quality: 82 })
      .toBuffer({ resolveWithObject: true });

    const now = new Date();
    const year = String(now.getUTCFullYear());
    const month = String(now.getUTCMonth() + 1).padStart(2, "0");
    const folder = `${year}/${month}`;
    const filename = `${randomUUID()}.webp`;
    const dir = path.join(process.cwd(), "storage", "uploads", year, month);
    await mkdir(dir, { recursive: true });
    await writeFile(path.join(dir, filename), data);

    const url = `/uploads/${folder}/${filename}`;
    const alt = formString(form, "alt", 250);
    const caption = formString(form, "caption", 300);
    const credit = formString(form, "credit", 150);

    const row = await one<{ id: number }>(
      `INSERT INTO media (url, filename, original_name, alt, caption, credit, mime, size, width, height, uploaded_by)
       VALUES ($1, $2, $3, $4, $5, $6, 'image/webp', $7, $8, $9, $10)
       RETURNING id`,
      [
        url,
        filename,
        file.name ? file.name.slice(0, 200) : null,
        alt,
        caption,
        credit,
        data.length,
        info.width,
        info.height,
        user.id,
      ],
    );

    return NextResponse.json(
      {
        ok: true,
        media: {
          id: row?.id ?? null,
          url,
          width: info.width,
          height: info.height,
          alt,
          caption,
          credit,
          filename,
        },
      },
      { status: 201 },
    );
  } catch (error) {
    console.error("Image upload failed:", error);
    return errorResponse(
      "ছবিটি প্রক্রিয়া করা যায়নি। অন্য কোনো ছবি দিয়ে চেষ্টা করুন।",
      415,
    );
  }
}
