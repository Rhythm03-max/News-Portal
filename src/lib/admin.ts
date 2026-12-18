import { many, one } from "./db";
import { getCategories } from "./categories";
import { mapArticle } from "./articles";
import type {
  AdminUserRow,
  Article,
  AuthUser,
  Category,
  MediaItem,
} from "./types";

const ADMIN_FROM = `
  FROM articles a
  JOIN categories c ON c.id = a.category_id
  LEFT JOIN categories p ON p.id = c.parent_id
  LEFT JOIN users u ON u.id = a.author_id
`;

const ADMIN_COLUMNS = `
  a.id,
  a.title,
  a.subtitle,
  a.slug,
  a.summary,
  a.content_html AS "contentHtml",
  a.hero_image_url AS "heroImageUrl",
  a.hero_image_alt AS "heroImageAlt",
  a.hero_image_caption AS "heroImageCaption",
  a.hero_image_credit AS "heroImageCredit",
  a.category_id AS "categoryId",
  c.name AS "categoryName",
  c.slug AS "categorySlug",
  p.name AS "parentCategoryName",
  p.slug AS "parentCategorySlug",
  a.author_id AS "authorId",
  COALESCE(NULLIF(a.byline, ''), u.name, 'নিজস্ব প্রতিবেদক') AS "authorName",
  a.byline,
  a.tags,
  a.status,
  a.is_breaking AS "isBreaking",
  a.is_featured AS "isFeatured",
  a.is_lead AS "isLead",
  a.is_exclusive AS "isExclusive",
  a.views,
  a.reading_time AS "readingTime",
  a.seo_title AS "seoTitle",
  a.seo_description AS "seoDescription",
  a.published_at AS "publishedAt",
  a.scheduled_at AS "scheduledAt",
  a.created_at AS "createdAt",
  a.updated_at AS "updatedAt"
`;

function iso(value: unknown): string | null {
  if (!value) return null;
  if (value instanceof Date) return value.toISOString();
  return String(value);
}

export interface AdminArticleFilters {
  status?: string;
  q?: string;
  authorId?: number;
  limit?: number;
}

export async function listAdminArticles(
  filters: AdminArticleFilters = {},
): Promise<Article[]> {
  const conditions: string[] = ["TRUE"];
  const params: unknown[] = [];

  if (filters.status && filters.status !== "ALL") {
    params.push(filters.status);
    conditions.push(`a.status = $${params.length}`);
  }
  if (filters.authorId) {
    params.push(filters.authorId);
    conditions.push(`a.author_id = $${params.length}`);
  }
  if (filters.q && filters.q.trim()) {
    params.push(`%${filters.q.trim().replace(/[%_\\]/g, "\\$&")}%`);
    conditions.push(
      `(a.title ILIKE $${params.length} ESCAPE '\\' OR COALESCE(a.summary, '') ILIKE $${params.length} ESCAPE '\\')`,
    );
  }
  params.push(filters.limit ?? 100);

  const rows = await many(
    `SELECT ${ADMIN_COLUMNS} ${ADMIN_FROM}
     WHERE ${conditions.join(" AND ")}
     ORDER BY a.updated_at DESC
     LIMIT $${params.length}`,
    params,
  );
  return rows.map((row) => mapArticle(row as Record<string, unknown>));
}

export async function getAdminArticleById(id: number): Promise<Article | null> {
  const row = await one(
    `SELECT ${ADMIN_COLUMNS} ${ADMIN_FROM} WHERE a.id = $1 LIMIT 1`,
    [id],
  );
  return row ? mapArticle(row as Record<string, unknown>) : null;
}

export interface DashboardStats {
  total: number;
  published: number;
  pending: number;
  drafts: number;
  scheduled: number;
  archived: number;
  totalViews: number;
  recent: Article[];
  topViewed: Article[];
}

export async function getDashboardStats(
  user: AuthUser,
): Promise<DashboardStats> {
  const scopeByAuthor = user.role === "REPORTER";
  const params = scopeByAuthor ? [user.id] : [];
  const where = scopeByAuthor ? `WHERE author_id = $1` : "";

  const counts = await one<{
    total: number;
    published: number;
    pending: number;
    drafts: number;
    scheduled: number;
    archived: number;
    totalViews: number;
  }>(
    `SELECT
       COUNT(*)::int AS total,
       COUNT(*) FILTER (WHERE status = 'PUBLISHED')::int AS published,
       COUNT(*) FILTER (WHERE status = 'PENDING')::int AS pending,
       COUNT(*) FILTER (WHERE status = 'DRAFT')::int AS drafts,
       COUNT(*) FILTER (WHERE status = 'SCHEDULED')::int AS scheduled,
       COUNT(*) FILTER (WHERE status = 'ARCHIVED')::int AS archived,
       COALESCE(SUM(views), 0)::int AS "totalViews"
     FROM articles ${where}`,
    params,
  );

  const recent = await listAdminArticles({
    authorId: scopeByAuthor ? user.id : undefined,
    limit: 6,
  });

  const topRows = await many(
    `SELECT ${ADMIN_COLUMNS} ${ADMIN_FROM}
     WHERE a.status = 'PUBLISHED' ${scopeByAuthor ? "AND a.author_id = $1" : ""}
     ORDER BY a.views DESC
     LIMIT 5`,
    params,
  );

  return {
    total: counts?.total ?? 0,
    published: counts?.published ?? 0,
    pending: counts?.pending ?? 0,
    drafts: counts?.drafts ?? 0,
    scheduled: counts?.scheduled ?? 0,
    archived: counts?.archived ?? 0,
    totalViews: counts?.totalViews ?? 0,
    recent,
    topViewed: topRows.map((row) => mapArticle(row as Record<string, unknown>)),
  };
}

export interface AdminCategory extends Category {
  articleCount: number;
}

export async function listAdminCategories(): Promise<AdminCategory[]> {
  const [categories, counts] = await Promise.all([
    getCategories(true),
    many<{ categoryId: number; count: number }>(
      `SELECT category_id AS "categoryId", COUNT(*)::int AS count
       FROM articles GROUP BY category_id`,
    ),
  ]);
  const countMap = new Map(
    counts.map((row) => [row.categoryId, Number(row.count)]),
  );
  return categories.map((category) => ({
    ...category,
    articleCount: countMap.get(category.id) ?? 0,
  }));
}

export async function listMedia(limit = 120): Promise<MediaItem[]> {
  const rows = await many<Record<string, unknown>>(
    `SELECT id, url, filename, original_name AS "originalName", alt, caption,
            credit, mime, size, width, height, uploaded_by AS "uploadedBy",
            created_at AS "createdAt"
     FROM media
     ORDER BY created_at DESC
     LIMIT $1`,
    [limit],
  );
  return rows.map((row) => ({
    id: Number(row.id),
    url: String(row.url),
    filename: row.filename ? String(row.filename) : null,
    originalName: row.originalName ? String(row.originalName) : null,
    alt: row.alt ? String(row.alt) : null,
    caption: row.caption ? String(row.caption) : null,
    credit: row.credit ? String(row.credit) : null,
    mime: row.mime ? String(row.mime) : null,
    size: row.size === null || row.size === undefined ? null : Number(row.size),
    width: row.width === null || row.width === undefined ? null : Number(row.width),
    height: row.height === null || row.height === undefined ? null : Number(row.height),
    uploadedBy:
      row.uploadedBy === null || row.uploadedBy === undefined
        ? null
        : Number(row.uploadedBy),
    createdAt: iso(row.createdAt) ?? new Date().toISOString(),
  }));
}

export async function listUsers(): Promise<AdminUserRow[]> {
  return many<AdminUserRow>(
    `SELECT id, name, email, role, bio, is_active AS "isActive",
            created_at AS "createdAt"
     FROM users
     ORDER BY id ASC`,
  );
}
