"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { query } from "@/lib/db";
import { SETTINGS_KEYS } from "@/lib/settings";
import type { SiteSettings } from "@/lib/types";

const TEXT_FIELDS: Array<{
  field: keyof SiteSettings;
  label: string;
  max: number;
  required?: boolean;
}> = [
  { field: "siteName", label: "সাইটের নাম", max: 80, required: true },
  { field: "tagline", label: "ট্যাগলাইন", max: 200 },
  { field: "footerText", label: "ফুটার লেখা", max: 300 },
  { field: "contactEmail", label: "যোগাযোগের ইমেইল", max: 160 },
  { field: "facebookUrl", label: "ফেসবুক লিংক", max: 300 },
  { field: "youtubeUrl", label: "ইউটিউব লিংক", max: 300 },
];

function finish(kind: "ok" | "error", message: string): never {
  redirect(`/admin/settings?${kind}=${encodeURIComponent(message)}`);
}

function isHttpUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

export async function updateSettingsAction(form: FormData): Promise<void> {
  await requireAdmin();

  const values = {} as Record<keyof SiteSettings, string>;
  for (const meta of TEXT_FIELDS) {
    const raw = form.get(meta.field);
    const value = typeof raw === "string" ? raw.trim().slice(0, meta.max) : "";
    if (meta.required && value.length < 2) {
      finish("error", `${meta.label} লিখুন (কমপক্ষে ২ অক্ষর)।`);
    }
    if (meta.field === "contactEmail" && value && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
      finish("error", "যোগাযোগের ইমেইল সঠিক নয়।");
    }
    if (
      (meta.field === "facebookUrl" || meta.field === "youtubeUrl") &&
      value &&
      !isHttpUrl(value)
    ) {
      finish("error", `${meta.label} অবশ্যই http:// বা https:// দিয়ে শুরু হতে হবে।`);
    }
    values[meta.field] = value;
  }

  try {
    for (const meta of TEXT_FIELDS) {
      const key = SETTINGS_KEYS[meta.field];
      await query(
        `INSERT INTO settings (key, value, updated_at)
         VALUES ($1, $2, NOW())
         ON CONFLICT (key) DO UPDATE
         SET value = EXCLUDED.value, updated_at = NOW()`,
        [key, values[meta.field]],
      );
    }
  } catch (error) {
    console.error("Update settings failed:", error);
    finish("error", "সেটিংস সংরক্ষণ করা যায়নি। আবার চেষ্টা করুন।");
  }

  revalidatePath("/", "layout");
  revalidatePath("/admin/settings");
  finish("ok", "সাইট সেটিংস সংরক্ষণ করা হয়েছে।");
}
