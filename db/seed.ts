import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { Pool, type PoolClient } from "pg";
import bcrypt from "bcryptjs";
import {
  ARTICLE_SEED,
  CATEGORY_SEED,
  SETTINGS_SEED,
  USER_SEED,
  type SeedArticle,
} from "./seed-data";
import { estimateReadingTime } from "../src/lib/format";

interface Palette {
  bg1: string;
  bg2: string;
  accent: string;
  glow: string;
  chipInk: string;
}

const PALETTES: Record<string, Palette> = {
  desh: { bg1: "#3b0d0d", bg2: "#991b1b", accent: "#fecaca", glow: "#f87171", chipInk: "#450a0a" },
  bidesh: { bg1: "#0c2340", bg2: "#1d4ed8", accent: "#bfdbfe", glow: "#60a5fa", chipInk: "#0b1f3a" },
  "shilpo-sahitya": { bg1: "#2e1065", bg2: "#7c3aed", accent: "#ddd6fe", glow: "#a78bfa", chipInk: "#2e1065" },
  binodon: { bg1: "#431407", bg2: "#c2410c", accent: "#fed7aa", glow: "#fb923c", chipInk: "#431407" },
  motamot: { bg1: "#1c1917", bg2: "#57534e", accent: "#e7e5e4", glow: "#a8a29e", chipInk: "#1c1917" },
  projukti: { bg1: "#042f2e", bg2: "#0f766e", accent: "#99f6e4", glow: "#2dd4bf", chipInk: "#042f2e" },
  dhormo: { bg1: "#1e293b", bg2: "#0f766e", accent: "#fde68a", glow: "#fbbf24", chipInk: "#1e293b" },
  jolbayu: { bg1: "#052e16", bg2: "#15803d", accent: "#bbf7d0", glow: "#4ade80", chipInk: "#052e16" },
  banijjo: { bg1: "#422006", bg2: "#a16207", accent: "#fef08a", glow: "#facc15", chipInk: "#422006" },
  feature: { bg1: "#3f1d2e", bg2: "#9d174d", accent: "#fbcfe8", glow: "#f472b6", chipInk: "#3f1d2e" },
  shikkha: { bg1: "#172554", bg2: "#1e40af", accent: "#c7d2fe", glow: "#818cf8", chipInk: "#172554" },
  shastho: { bg1: "#083344", bg2: "#0e7490", accent: "#a5f3fc", glow: "#22d3ee", chipInk: "#083344" },
  jatiyo: { bg1: "#1e1b4b", bg2: "#4338ca", accent: "#e0e7ff", glow: "#818cf8", chipInk: "#1e1b4b" },
  rajniti: { bg1: "#450a0a", bg2: "#be123c", accent: "#fecdd3", glow: "#fb7185", chipInk: "#450a0a" },
  bibidho: { bg1: "#292524", bg2: "#78716c", accent: "#f5f5f4", glow: "#d6d3d1", chipInk: "#292524" },
  ongona: { bg1: "#4a044e", bg2: "#a21caf", accent: "#f5d0fe", glow: "#e879f9", chipInk: "#4a044e" },
};

const DEFAULT_PALETTE = PALETTES.rajniti;

function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function wrapTitle(title: string, maxChars: number, maxLines: number): string[] {
  const words = title.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let current = "";
  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (candidate.length <= maxChars || !current) {
      current = candidate;
    } else {
      lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  if (lines.length > maxLines) {
    const limited = lines.slice(0, maxLines);
    limited[maxLines - 1] = `${limited[maxLines - 1].slice(0, maxChars - 1)}…`;
    return limited;
  }
  return lines;
}

function buildCoverSvg(
  article: SeedArticle,
  categoryName: string,
  topSlug: string,
): string {
  const palette = PALETTES[topSlug] ?? DEFAULT_PALETTE;
  const lines = wrapTitle(article.title, 31, 3);
  const fontSize = lines.length >= 3 ? 48 : 54;
  const lineHeight = fontSize + 14;
  const startY = 560 - (lines.length - 1) * lineHeight;
  const chipWidth = Math.min(420, Math.max(130, categoryName.length * 25 + 56));

  const titleSvg = lines
    .map(
      (line, index) =>
        `<text x="60" y="${startY + index * lineHeight}" font-family="'Noto Serif Bengali', 'Hind Siliguri', 'SolaimanLipi', serif" font-size="${fontSize}" font-weight="700" fill="#ffffff">${escapeXml(line)}</text>`,
    )
    .join("\n  ");

  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="675" viewBox="0 0 1200 675" role="img" aria-label="${escapeXml(article.title)}">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${palette.bg1}"/>
      <stop offset="100%" stop-color="${palette.bg2}"/>
    </linearGradient>
    <linearGradient id="shade" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#000000" stop-opacity="0"/>
      <stop offset="100%" stop-color="#000000" stop-opacity="0.82"/>
    </linearGradient>
  </defs>
  <rect width="1200" height="675" fill="url(#bg)"/>
  <circle cx="980" cy="110" r="280" fill="${palette.glow}" opacity="0.3"/>
  <circle cx="1080" cy="560" r="200" fill="${palette.accent}" opacity="0.18"/>
  <path d="M0 540 L1200 280 L1200 675 L0 675 Z" fill="#000000" opacity="0.2"/>
  <g opacity="0.14" stroke="#ffffff" stroke-width="2">
    <path d="M60 0 V675" /><path d="M220 0 V675" /><path d="M380 0 V675" /><path d="M540 0 V675" />
    <path d="M700 0 V675" /><path d="M860 0 V675" /><path d="M1020 0 V675" />
    <path d="M0 120 H1200" /><path d="M0 270 H1200" /><path d="M0 420 H1200" />
  </g>
  <rect x="56" y="48" width="${chipWidth}" height="46" rx="23" fill="${palette.accent}"/>
  <text x="80" y="79" font-family="'Hind Siliguri', 'Noto Serif Bengali', 'SolaimanLipi', sans-serif" font-size="24" font-weight="700" fill="${palette.chipInk}">${escapeXml(categoryName)}</text>
  <text x="1144" y="82" text-anchor="end" font-family="'Noto Serif Bengali', 'Hind Siliguri', 'SolaimanLipi', serif" font-size="28" font-weight="700" fill="#ffffff" opacity="0.92">খবরপত্র</text>
  <rect x="0" y="240" width="1200" height="435" fill="url(#shade)"/>
  ${titleSvg}
  <text x="60" y="632" font-family="'Hind Siliguri', 'SolaimanLipi', sans-serif" font-size="22" fill="#ffffff" opacity="0.82">ছবি: খবরপত্র</text>
</svg>
`;
}

function buildContentHtml(article: SeedArticle): string {
  const parts: string[] = [];
  for (const detail of article.details) {
    parts.push(`<p>${escapeHtml(detail)}</p>`);
  }
  if (article.quote) {
    parts.push(
      `<blockquote><p>${escapeHtml(article.quote)}</p></blockquote>`,
    );
  }
  return parts.join("\n");
}

async function insertCategory(
  client: PoolClient,
  category: { name: string; slug: string; description?: string },
  parentId: number | null,
  displayOrder: number,
): Promise<number> {
  const result = await client.query<{ id: number }>(
    `INSERT INTO categories (name, slug, parent_id, description, display_order, show_in_menu, is_active)
     VALUES ($1, $2, $3, $4, $5, TRUE, TRUE)
     RETURNING id`,
    [category.name, category.slug, parentId, category.description ?? null, displayOrder],
  );
  return result.rows[0].id;
}

async function main() {
  if (!process.env.DATABASE_URL) {
    throw new Error("DATABASE_URL is not set. Run with: tsx --env-file=.env db/seed.ts");
  }

  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const schemaSql = await readFile(path.join(process.cwd(), "db", "schema.sql"), "utf8");
    await client.query(schemaSql);
    await client.query(
      `TRUNCATE TABLE article_revisions, articles, media, categories, users, settings
       RESTART IDENTITY CASCADE`,
    );

    for (const setting of SETTINGS_SEED) {
      await client.query(
        `INSERT INTO settings (key, value, updated_at) VALUES ($1, $2, NOW())
         ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = NOW()`,
        setting,
      );
    }

    const userIds = new Map<string, number>();
    for (const user of USER_SEED) {
      const hash = await bcrypt.hash(user.password, 10);
      const result = await client.query<{ id: number }>(
        `INSERT INTO users (name, email, password_hash, role, is_active, bio)
         VALUES ($1, $2, $3, $4, TRUE, $5)
         RETURNING id`,
        [user.name, user.email, hash, user.role, user.bio],
      );
      userIds.set(user.key, result.rows[0].id);
    }
    const adminId = userIds.get("admin")!;
    const editorId = userIds.get("editor")!;
    const reporterId = userIds.get("reporter")!;

    const categoryIds = new Map<string, number>();
    const categoryNames = new Map<string, string>();
    const topSlugBySlug = new Map<string, string>();

    let topOrder = 0;
    for (const parent of CATEGORY_SEED) {
      topOrder += 1;
      const parentId = await insertCategory(client, parent, null, topOrder);
      categoryIds.set(parent.slug, parentId);
      categoryNames.set(parent.slug, parent.name);
      topSlugBySlug.set(parent.slug, parent.slug);

      let childOrder = 0;
      for (const child of parent.children ?? []) {
        childOrder += 1;
        const childId = await insertCategory(client, child, parentId, childOrder);
        categoryIds.set(child.slug, childId);
        categoryNames.set(child.slug, child.name);
        topSlugBySlug.set(child.slug, parent.slug);
      }
    }

    const seedDir = path.join(process.cwd(), "storage", "uploads", "seed");
    await rm(seedDir, { recursive: true, force: true });
    await mkdir(seedDir, { recursive: true });

    const now = Date.now();
    let articleCount = 0;

    for (const article of ARTICLE_SEED) {
      const categoryId = categoryIds.get(article.categorySlug);
      if (!categoryId) {
        throw new Error(`Unknown category slug in seed: ${article.categorySlug}`);
      }
      const categoryName = categoryNames.get(article.categorySlug) ?? article.categorySlug;
      const topSlug = topSlugBySlug.get(article.categorySlug) ?? article.categorySlug;

      const svg = buildCoverSvg(article, categoryName, topSlug);
      const filename = `${article.slug}.svg`;
      await writeFile(path.join(seedDir, filename), svg, "utf8");
      const imageUrl = `/uploads/seed/${filename}`;

      const contentHtml = buildContentHtml(article);
      const readingTime = estimateReadingTime(
        `${article.title} ${article.summary} ${contentHtml}`,
      );

      const status = article.status ?? "PUBLISHED";
      let publishedAt: Date | null = null;
      let scheduledAt: Date | null = null;
      if (status === "PUBLISHED") {
        publishedAt = new Date(now - article.hoursAgo * 60 * 60 * 1000);
      } else if (status === "SCHEDULED") {
        const scheduledHours = article.scheduledInHours ?? 24;
        scheduledAt = new Date(now + scheduledHours * 60 * 60 * 1000);
      }

      const authorId =
        article.author === "admin"
          ? adminId
          : article.author === "editor"
            ? editorId
            : reporterId;

      const insert = await client.query<{ id: number }>(
        `INSERT INTO articles (
           title, subtitle, slug, summary, content_html,
           hero_image_url, hero_image_alt, hero_image_caption, hero_image_credit,
           category_id, author_id, byline, tags, status,
           is_breaking, is_featured, is_lead, is_exclusive,
           views, reading_time, seo_title, seo_description,
           published_at, scheduled_at, created_at, updated_at
         ) VALUES (
           $1, $2, $3, $4, $5,
           $6, $7, $8, $9,
           $10, $11, $12, $13, $14,
           $15, $16, $17, $18,
           $19, $20, $21, $22,
           $23, $24, $25, $25
         ) RETURNING id`,
        [
          article.title,
          article.subtitle,
          article.slug,
          article.summary,
          contentHtml,
          imageUrl,
          article.title,
          `${categoryName} — প্রতীকী ছবি`,
          "খবরপত্র",
          categoryId,
          authorId,
          article.byline ?? null,
          article.tags,
          status,
          Boolean(article.breaking),
          Boolean(article.featured),
          Boolean(article.lead),
          Boolean(article.exclusive),
          article.views,
          readingTime,
          article.title,
          article.summary.slice(0, 160),
          publishedAt,
          scheduledAt,
          new Date(now - article.hoursAgo * 60 * 60 * 1000 - 30 * 60 * 1000),
        ],
      );
      const articleId = insert.rows[0].id;

      await client.query(
        `INSERT INTO article_revisions (article_id, editor_id, version, snapshot)
         VALUES ($1, $2, 1, $3::jsonb)`,
        [
          articleId,
          authorId,
          JSON.stringify({
            note: "seed",
            status,
            title: article.title,
            summary: article.summary,
          }),
        ],
      );

      await client.query(
        `INSERT INTO media (url, filename, original_name, alt, caption, credit, mime, size, width, height, uploaded_by)
         VALUES ($1, $2, $2, $3, $4, $5, 'image/svg+xml', $6, 1200, 675, $7)`,
        [
          imageUrl,
          filename,
          article.title,
          `${categoryName} — প্রতীকী ছবি`,
          "খবরপত্র",
          Buffer.byteLength(svg, "utf8"),
          adminId,
        ],
      );

      articleCount += 1;
    }

    await client.query("COMMIT");
    console.log(
      `Seed complete: ${articleCount} articles, ${categoryIds.size} categories, ${USER_SEED.length} users.`,
    );
    console.log("Login credentials:");
    for (const user of USER_SEED) {
      console.log(`  ${user.role}: ${user.email} / ${user.password}`);
    }
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
    await pool.end();
  }
}

main().catch((error) => {
  console.error("Seed failed:", error);
  process.exit(1);
});
