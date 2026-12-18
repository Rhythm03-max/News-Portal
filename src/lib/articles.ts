import { many, one, query } from "./db";
import { buildCategoryTree, getCategories } from "./categories";
import type {
  Article,
  ArticleStatus,
  CategoryNode,
  HomeData,
  HomeSection,
} from "./types";

const CARD_COLUMNS = `
  a.id,
  a.title,
  a.subtitle,
  a.slug,
  a.summary,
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

const FULL_COLUMNS = `${CARD_COLUMNS}, a.content_html AS "contentHtml"`;

const FROM_JOIN = `
  FROM articles a
  JOIN categories c ON c.id = a.category_id
  LEFT JOIN categories p ON p.id = c.parent_id
  LEFT JOIN users u ON u.id = a.author_id
`;

const PUBLIC_WHERE = `a.status = 'PUBLISHED' AND a.published_at IS NOT NULL AND a.published_at <= NOW()`;

type DbRow = Record<string, unknown>;

function iso(value: unknown): string | null {
  if (!value) return null;
  if (value instanceof Date) return value.toISOString();
  return String(value);
}

export function mapArticle(row: DbRow): Article {
  return {
    id: Number(row.id),
    title: String(row.title ?? ""),
    subtitle: row.subtitle ? String(row.subtitle) : null,
    slug: String(row.slug ?? ""),
    summary: row.summary ? String(row.summary) : null,
    contentHtml: row.contentHtml ? String(row.contentHtml) : "",
    heroImageUrl: row.heroImageUrl ? String(row.heroImageUrl) : null,
    heroImageAlt: row.heroImageAlt ? String(row.heroImageAlt) : null,
    heroImageCaption: row.heroImageCaption
      ? String(row.heroImageCaption)
      : null,
    heroImageCredit: row.heroImageCredit
      ? String(row.heroImageCredit)
      : null,
    categoryId: Number(row.categoryId),
    categoryName: String(row.categoryName ?? ""),
    categorySlug: String(row.categorySlug ?? ""),
    parentCategoryName: row.parentCategoryName
      ? String(row.parentCategoryName)
      : null,
    parentCategorySlug: row.parentCategorySlug
      ? String(row.parentCategorySlug)
      : null,
    authorId: row.authorId ? Number(row.authorId) : null,
    authorName: String(row.authorName ?? "নিজস্ব প্রতিবেদক"),
    byline: row.byline ? String(row.byline) : null,
    tags: Array.isArray(row.tags) ? (row.tags as string[]) : [],
    status: String(row.status ?? "DRAFT") as ArticleStatus,
    isBreaking: Boolean(row.isBreaking),
    isFeatured: Boolean(row.isFeatured),
    isLead: Boolean(row.isLead),
    isExclusive: Boolean(row.isExclusive),
    views: Number(row.views ?? 0),
    readingTime: Number(row.readingTime ?? 1),
    seoTitle: row.seoTitle ? String(row.seoTitle) : null,
    seoDescription: row.seoDescription ? String(row.seoDescription) : null,
    publishedAt: iso(row.publishedAt),
    scheduledAt: iso(row.scheduledAt),
    createdAt: iso(row.createdAt) ?? new Date().toISOString(),
    updatedAt: iso(row.updatedAt) ?? new Date().toISOString(),
  };
}

export async function publishDueScheduled(): Promise<void> {
  await query(
    `UPDATE articles
     SET status = 'PUBLISHED',
         published_at = COALESCE(scheduled_at, NOW()),
         updated_at = NOW()
     WHERE status = 'SCHEDULED'
       AND scheduled_at IS NOT NULL
       AND scheduled_at <= NOW()`,
  );
}

async function listPublishedCards(
  limit: number,
  offset = 0,
): Promise<Article[]> {
  const rows = await many(
    `SELECT ${CARD_COLUMNS} ${FROM_JOIN}
     WHERE ${PUBLIC_WHERE}
     ORDER BY a.published_at DESC
     LIMIT $1 OFFSET $2`,
    [limit, offset],
  );
  return rows.map((row) => mapArticle(row as DbRow));
}

export async function getBreakingArticles(limit = 8): Promise<Article[]> {
  const rows = await many(
    `SELECT ${CARD_COLUMNS} ${FROM_JOIN}
     WHERE ${PUBLIC_WHERE} AND a.is_breaking = TRUE
     ORDER BY a.published_at DESC
     LIMIT $1`,
    [limit],
  );
  return rows.map((row) => mapArticle(row as DbRow));
}

export async function getMostRead(limit = 6): Promise<Article[]> {
  const rows = await many(
    `SELECT ${CARD_COLUMNS} ${FROM_JOIN}
     WHERE ${PUBLIC_WHERE}
     ORDER BY a.views DESC, a.published_at DESC
     LIMIT $1`,
    [limit],
  );
  return rows.map((row) => mapArticle(row as DbRow));
}

export async function getHomeData(): Promise<HomeData> {
  await publishDueScheduled();

  const [categories, breaking, mostRead, cards, countRow] = await Promise.all([
    getCategories(),
    getBreakingArticles(),
    getMostRead(6),
    listPublishedCards(120),
    one<{ count: number }>(
      `SELECT COUNT(*)::int AS count FROM articles a WHERE ${PUBLIC_WHERE}`,
    ),
  ]);

  const lead = cards.find((article) => article.isLead) ?? cards[0] ?? null;
  const rest = lead ? cards.filter((article) => article.id !== lead.id) : cards;
  const featured = rest.filter((article) => article.isFeatured);
  const secondaryIds = new Set<number>();
  const secondary: Article[] = [];
  for (const article of [...featured, ...rest]) {
    if (secondary.length >= 6) break;
    if (secondaryIds.has(article.id)) continue;
    secondaryIds.add(article.id);
    secondary.push(article);
  }

  const tree = buildCategoryTree(categories);
  const sections: HomeSection[] = [];
  for (const category of tree) {
    const scope = new Set([category.id, ...category.children.map((c) => c.id)]);
    const inSection = cards.filter((article) => scope.has(article.categoryId));
    if (inSection.length === 0) continue;
    sections.push({
      category,
      lead: inSection[0],
      items: inSection.slice(1, 5),
    });
  }

  return {
    lead,
    secondary,
    latest: cards.slice(0, 12),
    sections,
    mostRead,
    breaking,
    totalPublished: countRow?.count ?? 0,
  };
}

export async function getArticleBySlug(slug: string): Promise<Article | null> {
  await publishDueScheduled();
  const row = await one(
    `SELECT ${FULL_COLUMNS} ${FROM_JOIN}
     WHERE a.slug = $1 AND ${PUBLIC_WHERE}
     LIMIT 1`,
    [slug],
  );
  return row ? mapArticle(row as DbRow) : null;
}

export async function getRelatedArticles(
  article: Article,
  limit = 4,
): Promise<Article[]> {
  const categories = await getCategories();
  const current = categories.find((c) => c.id === article.categoryId);
  const parentId = current?.parentId ?? current?.id ?? article.categoryId;
  const scopeIds = categories
    .filter(
      (c) =>
        c.id === article.categoryId ||
        c.parentId === article.categoryId ||
        c.parentId === parentId,
    )
    .map((c) => c.id);
  if (!scopeIds.includes(article.categoryId)) scopeIds.push(article.categoryId);

  const rows = await many(
    `SELECT ${CARD_COLUMNS} ${FROM_JOIN}
     WHERE ${PUBLIC_WHERE}
       AND a.id <> $1
       AND a.category_id = ANY($2::int[])
     ORDER BY (a.category_id = $3) DESC, a.published_at DESC
     LIMIT $4`,
    [article.id, scopeIds, article.categoryId, limit],
  );
  const related = rows.map((row) => mapArticle(row as DbRow));
  if (related.length >= limit) return related;

  const excludeIds = [article.id, ...related.map((item) => item.id)];
  const fillRows = await many(
    `SELECT ${CARD_COLUMNS} ${FROM_JOIN}
     WHERE ${PUBLIC_WHERE}
       AND NOT (a.id = ANY($1::int[]))
     ORDER BY a.published_at DESC
     LIMIT $2`,
    [excludeIds, limit - related.length],
  );
  return [...related, ...fillRows.map((row) => mapArticle(row as DbRow))];
}

interface PaginatedResult {
  articles: Article[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

async function paginatedArticles(
  whereSql: string,
  params: unknown[],
  page: number,
  pageSize: number,
): Promise<PaginatedResult> {
  const safePage = Math.max(1, Math.floor(page) || 1);
  const offset = (safePage - 1) * pageSize;
  const [countRow, rows] = await Promise.all([
    one<{ count: number }>(
      `SELECT COUNT(*)::int AS count FROM articles a WHERE ${whereSql}`,
      params,
    ),
    many(
      `SELECT ${CARD_COLUMNS} ${FROM_JOIN}
       WHERE ${whereSql}
       ORDER BY a.published_at DESC
       LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
      [...params, pageSize, offset],
    ),
  ]);
  const total = countRow?.count ?? 0;
  return {
    articles: rows.map((row) => mapArticle(row as DbRow)),
    total,
    page: safePage,
    pageSize,
    totalPages: Math.max(1, Math.ceil(total / pageSize)),
  };
}

export async function getLatestPage(page = 1, pageSize = 12) {
  await publishDueScheduled();
  return paginatedArticles(PUBLIC_WHERE, [], page, pageSize);
}

export async function getCategoryArticles(
  scopeIds: number[],
  page = 1,
  pageSize = 10,
) {
  await publishDueScheduled();
  return paginatedArticles(
    `${PUBLIC_WHERE} AND a.category_id = ANY($1::int[])`,
    [scopeIds],
    page,
    pageSize,
  );
}

export async function getTagArticles(tag: string, page = 1, pageSize = 10) {
  await publishDueScheduled();
  return paginatedArticles(
    `${PUBLIC_WHERE} AND EXISTS (
       SELECT 1 FROM unnest(a.tags) AS t WHERE LOWER(t) = LOWER($1)
     )`,
    [tag],
    page,
    pageSize,
  );
}

export async function getAuthorArticles(
  authorId: number,
  page = 1,
  pageSize = 10,
) {
  await publishDueScheduled();
  return paginatedArticles(
    `${PUBLIC_WHERE} AND a.author_id = $1`,
    [authorId],
    page,
    pageSize,
  );
}

export interface AuthorProfile {
  id: number;
  name: string;
  role: string;
  bio: string | null;
  avatarUrl: string | null;
}

export async function getAuthorById(id: number): Promise<AuthorProfile | null> {
  return one<AuthorProfile>(
    `SELECT id, name, role, bio, avatar_url AS "avatarUrl"
     FROM users
     WHERE id = $1 AND is_active = TRUE`,
    [id],
  );
}

export async function searchArticles(q: string): Promise<Article[]> {
  const term = q.trim();
  if (!term) return [];
  await publishDueScheduled();
  const escaped = term
    .replace(/\\/g, "\\\\")
    .replace(/%/g, "\\%")
    .replace(/_/g, "\\_");
  const like = `%${escaped}%`;
  const rows = await many(
    `SELECT ${CARD_COLUMNS} ${FROM_JOIN}
     WHERE ${PUBLIC_WHERE}
       AND (
         a.title ILIKE $1 ESCAPE '\\'
         OR COALESCE(a.subtitle, '') ILIKE $1 ESCAPE '\\'
         OR COALESCE(a.summary, '') ILIKE $1 ESCAPE '\\'
         OR a.content_html ILIKE $1 ESCAPE '\\'
         OR EXISTS (
           SELECT 1 FROM unnest(a.tags) AS t
           WHERE t ILIKE $1 ESCAPE '\\'
         )
       )
     ORDER BY (a.title ILIKE $1 ESCAPE '\\') DESC, a.published_at DESC
     LIMIT 40`,
    [like],
  );
  return rows.map((row) => mapArticle(row as DbRow));
}

export async function incrementArticleViews(id: number): Promise<void> {
  await query(
    `UPDATE articles SET views = views + 1
     WHERE id = $1 AND status = 'PUBLISHED'`,
    [id],
  );
}

export async function getCategoriesForHome(): Promise<CategoryNode[]> {
  return buildCategoryTree(await getCategories());
}
