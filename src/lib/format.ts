const BN_LOCALE = "bn-BD";
const DHAKA_TIME_ZONE = "Asia/Dhaka";

function toDate(value: string | Date): Date {
  return value instanceof Date ? value : new Date(value);
}

export function formatBanglaNumber(value: number): string {
  try {
    return new Intl.NumberFormat(BN_LOCALE).format(value);
  } catch {
    return String(value);
  }
}

export function formatDateBn(value: string | Date | null | undefined): string {
  if (!value) return "";
  const date = toDate(value);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat(BN_LOCALE, {
    timeZone: DHAKA_TIME_ZONE,
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(date);
}

export function formatTimeBn(value: string | Date | null | undefined): string {
  if (!value) return "";
  const date = toDate(value);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat(BN_LOCALE, {
    timeZone: DHAKA_TIME_ZONE,
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  }).format(date);
}

export function formatDateTimeBn(
  value: string | Date | null | undefined,
): string {
  if (!value) return "";
  const date = toDate(value);
  if (Number.isNaN(date.getTime())) return "";
  return `${formatDateBn(date)}, ${formatTimeBn(date)}`;
}

export function formatRelativeBn(
  value: string | Date | null | undefined,
): string {
  if (!value) return "";
  const date = toDate(value);
  if (Number.isNaN(date.getTime())) return "";
  const diffSeconds = Math.floor((Date.now() - date.getTime()) / 1000);

  if (diffSeconds < 45) return "এইমাত্র";
  if (diffSeconds < 3600) {
    return `${formatBanglaNumber(Math.max(1, Math.round(diffSeconds / 60)))} মিনিট আগে`;
  }
  if (diffSeconds < 86400) {
    return `${formatBanglaNumber(Math.max(1, Math.round(diffSeconds / 3600)))} ঘণ্টা আগে`;
  }
  if (diffSeconds < 86400 * 7) {
    return `${formatBanglaNumber(Math.max(1, Math.round(diffSeconds / 86400)))} দিন আগে`;
  }
  return formatDateBn(date);
}

export function getTodayDateStrip(): { bangla: string; hijri: string } {
  const now = new Date();
  let bangla = "";
  let hijri = "";
  try {
    bangla = new Intl.DateTimeFormat(BN_LOCALE, {
      timeZone: DHAKA_TIME_ZONE,
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
    }).format(now);
  } catch {
    bangla = formatDateBn(now);
  }
  try {
    hijri = new Intl.DateTimeFormat("bn-BD-u-ca-islamic", {
      timeZone: DHAKA_TIME_ZONE,
      day: "numeric",
      month: "long",
      year: "numeric",
    }).format(now);
  } catch {
    hijri = "";
  }
  return { bangla, hijri };
}

export function estimateReadingTime(html: string): number {
  const text = html
    .replace(/<[^>]*>/g, " ")
    .replace(/&[a-z]+;/gi, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (!text) return 1;
  const words = text.split(" ").filter(Boolean).length;
  return Math.max(1, Math.ceil(words / 180));
}

export function formatDateTimeLocalDhaka(
  value: string | Date | null | undefined,
): string {
  if (!value) return "";
  const date = toDate(value);
  if (Number.isNaN(date.getTime())) return "";
  const parts = new Intl.DateTimeFormat("sv-SE", {
    timeZone: DHAKA_TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(date);
  const map: Record<string, string> = {};
  for (const part of parts) map[part.type] = part.value;
  return `${map.year}-${map.month}-${map.day}T${map.hour}:${map.minute}`;
}

/** Bangladesh has a fixed UTC+6 offset with no daylight saving. */
export function parseDhakaLocalDateTime(value: string): Date | null {
  if (!value) return null;
  const normalized = value.length === 16 ? `${value}:00` : value;
  const date = new Date(`${normalized}+06:00`);
  return Number.isNaN(date.getTime()) ? null : date;
}
