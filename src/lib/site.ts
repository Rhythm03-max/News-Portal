import type { SiteSettings } from "./types";

export const SITE_DEFAULTS: SiteSettings = {
  siteName: "খবরপত্র",
  tagline: "সত্যের সন্ধানে, প্রতি মুহূর্তে",
  footerText: "স্বাধীন ও নির্ভরযোগ্য সংবাদের ঠিকানা।",
  contactEmail: "info@khoborpotro.local",
  facebookUrl: "",
  youtubeUrl: "",
};

export function getSiteUrl(): string {
  return (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(
    /\/$/,
    "",
  );
}
