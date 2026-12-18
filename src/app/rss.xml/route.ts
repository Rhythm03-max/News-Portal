import { many } from "@/lib/db";
import { getSettings } from "@/lib/settings";
import { getSiteUrl } from "@/lib/site";

export const dynamic = "force-dynamic";

function xmlEscape(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

interface FeedRow {
  title: string;
  slug: string;
  summary: string | null;
  categoryName: string;
  publishedAt: Date | string;
}

export async function GET() {
  const base = getSiteUrl();
  const [settings, rows] = await Promise.all([
    getSettings(),
    many<FeedRow>(
      `SELECT a.title, a.slug, a.summary, c.name AS "categoryName",
              a.published_at AS "publishedAt"
       FROM articles a
       JOIN categories c ON c.id = a.category_id
       WHERE a.status = 'PUBLISHED'
         AND a.published_at IS NOT NULL
         AND a.published_at <= NOW()
       ORDER BY a.published_at DESC
       LIMIT 30`,
    ),
  ]);

  const items = rows
    .map((row) => {
      const link = `${base}/article/${row.slug}`;
      return `    <item>
      <title>${xmlEscape(row.title)}</title>
      <link>${xmlEscape(link)}</link>
      <guid isPermaLink="true">${xmlEscape(link)}</guid>
      <pubDate>${new Date(row.publishedAt).toUTCString()}</pubDate>
      <category>${xmlEscape(row.categoryName)}</category>
      <description>${xmlEscape(row.summary ?? row.title)}</description>
    </item>`;
    })
    .join("\n");

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${xmlEscape(settings.siteName)}</title>
    <link>${xmlEscape(base)}</link>
    <description>${xmlEscape(settings.tagline)}</description>
    <language>bn</language>
    <lastBuildDate>${new Date().toUTCString()}</lastBuildDate>
    <atom:link href="${xmlEscape(`${base}/rss.xml`)}" rel="self" type="application/rss+xml" />
${items}
  </channel>
</rss>
`;

  return new Response(xml, {
    status: 200,
    headers: {
      "Content-Type": "application/rss+xml; charset=utf-8",
      "Cache-Control": "public, max-age=300, s-maxage=300",
    },
  });
}
