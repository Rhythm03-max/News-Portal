import { many } from "./db";
import { SITE_DEFAULTS } from "./site";
import type { SiteSettings } from "./types";

const KEY_MAP: Record<keyof SiteSettings, string> = {
  siteName: "site_name",
  tagline: "site_tagline",
  footerText: "footer_text",
  contactEmail: "contact_email",
  facebookUrl: "facebook_url",
  youtubeUrl: "youtube_url",
};

export async function getSettings(): Promise<SiteSettings> {
  const settings: SiteSettings = { ...SITE_DEFAULTS };
  try {
    const rows = await many<{ key: string; value: string }>(
      "SELECT key, value FROM settings",
    );
    const map = new Map(rows.map((row) => [row.key, row.value]));
    (Object.keys(KEY_MAP) as (keyof SiteSettings)[]).forEach((field) => {
      const value = map.get(KEY_MAP[field]);
      if (typeof value === "string" && value.length > 0) {
        settings[field] = value;
      }
    });
  } catch {
    // Fall back to defaults when settings table is unavailable.
  }
  return settings;
}

export const SETTINGS_KEYS = KEY_MAP;
