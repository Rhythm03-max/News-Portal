import { many } from "@/lib/db";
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

interface NewsRow {
  title: string;
  slug: string;
  publishedAt: Date | string;
  keywords: string[] | null;
}

export async function GET() {
  const base = getSiteUrl();
  const rows = await many<NewsRow>(
    `SELECT title, slug, published_at AS "publishedAt", tags AS keywords
     FROM articles
     WHERE status = 'PUBLISHED'
       AND published_at IS NOT NULL
       AND published_at >= NOW() - INTERVAL '48 hours'
       AND published_at <= NOW()
     ORDER BY published_at DESC
     LIMIT 1000`,
  );

  const urls = rows
    .map((row) => {
      const url = `${base}/article/${row.slug}`;
      const date = new Date(row.publishedAt).toISOString();
      const keywords =
        Array.isArray(row.keywords) && row.keywords.length > 0
          ? `<news:keywords>${xmlEscape(row.keywords.join(", "))}</news:keywords>`
          : "";
      return `  <url>
    <loc>${xmlEscape(url)}</loc>
    <news:news>
      <news:publication>
        <news:name>খবরপত্র</news:name>
        <news:language>bn</news:language>
      </news:publication>
      <news:publication_date>${date}</news:publication_date>
      <news:title>${xmlEscape(row.title)}</news:title>
      ${keywords}
    </news:news>
  </url>`;
    })
    .join("\n");

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:news="http://www.google.com/schemas/sitemap-news/0.9">
${urls}
</urlset>
`;

  return new Response(xml, {
    status: 200,
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control": "public, max-age=300, s-maxage=300",
    },
  });
}
