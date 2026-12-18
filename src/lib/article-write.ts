import { one, query } from "./db";
import { getCategories } from "./categories";
import { estimateReadingTime, parseDhakaLocalDateTime } from "./format";
import { htmlToPlainText, sanitizeArticleHtml } from "./sanitize";
import { randomSuffix, slugifyBase } from "./slug";
import { getAdminArticleById } from "./admin";
import type {
  Article,
  ArticleAction,
  ArticleStatus,
  AuthUser,
} from "./types";

export class ArticleWriteError extends Error {
  status: number;
  constructor(message: string, status = 400) {
    super(message);
    this.name = "ArticleWriteError";
    this.status = status;
  }
}

const ACTIONS: ArticleAction[] = [
  "draft",
  "submit",
  "publish",
  "schedule",
  "archive",
];

function text(value: unknown, max: number): string {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

function nullableText(value: unknown, max: number): string | null {
  const trimmed = text(value, max);
  return trimmed.length > 0 ? trimmed : null;
}

function pickString(
  body: Record<string, unknown>,
  key: string,
  fallback: string,
  max: number,
): string {
  if (body[key] === undefined) return fallback;
  return text(body[key], max);
}

function pickNullableString(
  body: Record<string, unknown>,
  key: string,
  fallback: string | null,
  max: number,
): string | null {
  if (body[key] === undefined) return fallback;
  return nullableText(body[key], max);
}

function pickBool(
  body: Record<string, unknown>,
  key: string,
  fallback: boolean,
): boolean {
  if (body[key] === undefined) return fallback;
  const value = body[key];
  return value === true || value === "true" || value === "on" || value === 1;
}

function parseTags(body: Record<string, unknown>, fallback: string[]): string[] {
  if (body.tags === undefined) return fallback;
  const raw = body.tags;
  const list = Array.isArray(raw)
    ? raw
    : typeof raw === "string"
      ? raw.split(/[,،\n]/)
      : [];
  const seen = new Set<string>();
  const tags: string[] = [];
  for (const item of list) {
    const tag = String(item ?? "").trim().slice(0, 50);
    if (!tag) continue;
    const key = tag.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    tags.push(tag);
    if (tags.length >= 12) break;
  }
  return tags;
}

function isEditorial(user: AuthUser): boolean {
  return user.role === "ADMIN" || user.role === "EDITOR";
}

function normalizeSlugInput(raw: string): string {
  return raw
    .toLowerCase()
    .trim()
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");
}

async function ensureUniqueSlug(
  base: string,
  excludeId: number | null,
): Promise<string> {
  let candidate = base;
  for (let attempt = 0; attempt < 8; attempt += 1) {
    const existing = await one<{ id: number }>(
      `SELECT id FROM articles WHERE slug = $1 LIMIT 1`,
      [candidate],
    );
    if (!existing || existing.id === excludeId) return candidate;
    candidate = `${base}-${randomSuffix(4)}`;
  }
  return `${base}-${Date.now().toString(36)}`;
}

interface ResolvedFields {
  title: string;
  subtitle: string | null;
  summary: string | null;
  contentHtml: string;
  heroImageUrl: string | null;
  heroImageAlt: string | null;
  heroImageCaption: string | null;
  heroImageCredit: string | null;
  categoryId: number;
  categoryName: string;
  byline: string | null;
  tags: string[];
  seoTitle: string | null;
  seoDescription: string | null;
  isBreaking: boolean;
  isFeatured: boolean;
  isLead: boolean;
  isExclusive: boolean;
}

async function resolveFields(
  body: Record<string, unknown>,
  user: AuthUser,
  existing: Article | null,
): Promise<ResolvedFields> {
  const title = pickString(body, "title", existing?.title ?? "", 200);
  if (title.length < 2) {
    throw new ArticleWriteError("সংবাদের শিরোনাম লিখুন (কমপক্ষে ২ অক্ষর)।", 422);
  }

  const subtitle = pickNullableString(
    body,
    "subtitle",
    existing?.subtitle ?? null,
    300,
  );
  const summary = pickNullableString(
    body,
    "summary",
    existing?.summary ?? null,
    600,
  );

  let rawContent = existing?.contentHtml ?? "";
  if (body.contentHtml !== undefined) {
    if (typeof body.contentHtml !== "string") {
      throw new ArticleWriteError("সংবাদের বিষয়বস্তু সঠিক নয়।", 422);
    }
    rawContent = body.contentHtml;
  }
  if (rawContent.length > 200_000) {
    throw new ArticleWriteError("সংবাদের বিষয়বস্তু অনেক বড় হয়ে গেছে।", 413);
  }
  const contentHtml = sanitizeArticleHtml(rawContent);

  let categoryId = existing?.categoryId ?? 0;
  if (body.categoryId !== undefined) {
    categoryId = Number(body.categoryId);
  }
  const categories = await getCategories(true);
  const category = categories.find(
    (item) => item.id === categoryId && item.isActive,
  );
  if (!category) {
    throw new ArticleWriteError("একটি সক্রিয় বিভাগ নির্বাচন করুন।", 422);
  }

  const editorial = isEditorial(user);
  const heroImageUrl = pickNullableString(
    body,
    "heroImageUrl",
    existing?.heroImageUrl ?? null,
    500,
  );
  if (
    heroImageUrl &&
    !/^(\/|https?:\/\/)/i.test(heroImageUrl)
  ) {
    throw new ArticleWriteError("ছবির ঠিকানা সঠিক নয়।", 422);
  }

  return {
    title,
    subtitle,
    summary,
    contentHtml,
    heroImageUrl,
    heroImageAlt: pickNullableString(
      body,
      "heroImageAlt",
      existing?.heroImageAlt ?? null,
      250,
    ),
    heroImageCaption: pickNullableString(
      body,
      "heroImageCaption",
      existing?.heroImageCaption ?? null,
      300,
    ),
    heroImageCredit: pickNullableString(
      body,
      "heroImageCredit",
      existing?.heroImageCredit ?? null,
      150,
    ),
    categoryId: category.id,
    categoryName: category.name,
    byline: pickNullableString(
      body,
      "byline",
      existing?.byline ?? null,
      120,
    ),
    tags: parseTags(body, existing?.tags ?? []),
    seoTitle: pickNullableString(
      body,
      "seoTitle",
      existing?.seoTitle ?? null,
      200,
    ),
    seoDescription: pickNullableString(
      body,
      "seoDescription",
      existing?.seoDescription ?? null,
      320,
    ),
    isBreaking: editorial
      ? pickBool(body, "isBreaking", existing?.isBreaking ?? false)
      : (existing?.isBreaking ?? false),
    isFeatured: editorial
      ? pickBool(body, "isFeatured", existing?.isFeatured ?? false)
      : (existing?.isFeatured ?? false),
    isLead: editorial
      ? pickBool(body, "isLead", existing?.isLead ?? false)
      : (existing?.isLead ?? false),
    isExclusive: editorial
      ? pickBool(body, "isExclusive", existing?.isExclusive ?? false)
      : (existing?.isExclusive ?? false),
  };
}

interface ResolvedStatus {
  status: ArticleStatus;
  publishedAt: Date | null;
  scheduledAt: Date | null;
}

function resolveStatus(
  action: ArticleAction,
  body: Record<string, unknown>,
  existing: Article | null,
): ResolvedStatus {
  if (action === "publish") {
    return {
      status: "PUBLISHED",
      publishedAt:
        existing?.status === "PUBLISHED" && existing.publishedAt
          ? new Date(existing.publishedAt)
          : new Date(),
      scheduledAt: null,
    };
  }
  if (action === "schedule") {
    const raw =
      typeof body.scheduledAt === "string" ? body.scheduledAt : "";
    const scheduledAt = parseDhakaLocalDateTime(raw);
    if (!scheduledAt) {
      throw new ArticleWriteError("সঠিক সময়সূচি নির্বাচন করুন।", 422);
    }
    if (scheduledAt.getTime() <= Date.now()) {
      throw new ArticleWriteError("সময়সূচি ভবিষ্যতের হতে হবে।", 422);
    }
    return { status: "SCHEDULED", publishedAt: null, scheduledAt };
  }
  if (action === "archive") {
    return {
      status: "ARCHIVED",
      publishedAt: existing?.publishedAt ? new Date(existing.publishedAt) : null,
      scheduledAt: null,
    };
  }
  if (action === "submit") {
    return { status: "PENDING", publishedAt: null, scheduledAt: null };
  }
  return { status: "DRAFT", publishedAt: null, scheduledAt: null };
}

function assertPermissions(
  user: AuthUser,
  action: ArticleAction,
  existing: Article | null,
): void {
  if (user.role === "REPORTER") {
    if (action !== "draft" && action !== "submit") {
      throw new ArticleWriteError(
        "প্রতিবেদক সংবাদ প্রকাশ, সময়সূচি বা আর্কাইভ করতে পারেন না।",
        403,
      );
    }
    if (existing) {
      if (existing.authorId !== user.id) {
        throw new ArticleWriteError(
          "এই সংবাদের ওপর আপনার সম্পাদনার অনুমতি নেই।",
          403,
        );
      }
      if (existing.status !== "DRAFT" && existing.status !== "PENDING") {
        throw new ArticleWriteError(
          "প্রকাশিত বা আর্কাইভ করা সংবাদ প্রতিবেদক সম্পাদনা করতে পারেন না।",
          403,
        );
      }
    }
  }
}

function assertPublishable(
  fields: ResolvedFields,
  status: ArticleStatus,
): void {
  if (status !== "PUBLISHED" && status !== "SCHEDULED") return;
  if (!fields.summary) {
    throw new ArticleWriteError(
      "প্রকাশের আগে সংবাদের সংক্ষিপ্ত সারাংশ লিখুন।",
      422,
    );
  }
  if (!htmlToPlainText(fields.contentHtml)) {
    throw new ArticleWriteError(
      "প্রকাশের আগে সংবাদের বিষয়বস্তু লিখুন।",
      422,
    );
  }
  if (!fields.heroImageUrl) {
    throw new ArticleWriteError(
      "প্রকাশের আগে সংবাদের মূল ছবি যোগ করুন।",
      422,
    );
  }
}

async function nextSlug(
  body: Record<string, unknown>,
  title: string,
  existing: Article | null,
): Promise<string> {
  if (body.slug === undefined && existing) return existing.slug;

  const rawSlug = typeof body.slug === "string" ? body.slug.trim() : "";
  let base: string;
  if (rawSlug) {
    const normalized = normalizeSlugInput(rawSlug);
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(normalized)) {
      throw new ArticleWriteError(
        "স্লাগে শুধু ইংরেজি ছোট হাতের অক্ষর, সংখ্যা ও হাইফেন ব্যবহার করুন।",
        422,
      );
    }
    base = normalized.slice(0, 110);
  } else if (existing && body.slug === undefined) {
    base = existing.slug;
  } else {
    const transliterated = slugifyBase(title);
    base = transliterated.length >= 3
      ? transliterated.slice(0, 110)
      : `news-${Date.now().toString(36)}`;
  }
  return ensureUniqueSlug(base, existing?.id ?? null);
}

async function recordRevision(
  articleId: number,
  editorId: number,
  snapshot: Record<string, unknown>,
): Promise<void> {
  const versionRow = await one<{ version: number }>(
    `SELECT COALESCE(MAX(version), 0) + 1 AS version
     FROM article_revisions WHERE article_id = $1`,
    [articleId],
  );
  await query(
    `INSERT INTO article_revisions (article_id, editor_id, version, snapshot)
     VALUES ($1, $2, $3, $4::jsonb)`,
    [articleId, editorId, versionRow?.version ?? 1, JSON.stringify(snapshot)],
  );
}

export async function createArticleFromBody(
  user: AuthUser,
  body: Record<string, unknown>,
): Promise<Article> {
  const action = (
    typeof body.action === "string" ? body.action : "draft"
  ) as ArticleAction;
  if (!ACTIONS.includes(action)) {
    throw new ArticleWriteError("অবৈধ কাজের অনুরোধ।", 400);
  }
  assertPermissions(user, action, null);

  const fields = await resolveFields(body, user, null);
  const { status, publishedAt, scheduledAt } = resolveStatus(action, body, null);
  assertPublishable(fields, status);
  const slug = await nextSlug(body, fields.title, null);
  const readingTime = estimateReadingTime(
    `${fields.title} ${fields.summary ?? ""} ${fields.contentHtml}`,
  );

  const inserted = await one<{ id: number }>(
    `INSERT INTO articles (
       title, subtitle, slug, summary, content_html,
       hero_image_url, hero_image_alt, hero_image_caption, hero_image_credit,
       category_id, author_id, byline, tags, status,
       is_breaking, is_featured, is_lead, is_exclusive,
       views, reading_time, seo_title, seo_description,
       published_at, scheduled_at
     ) VALUES (
       $1, $2, $3, $4, $5,
       $6, $7, $8, $9,
       $10, $11, $12, $13, $14,
       $15, $16, $17, $18,
       0, $19, $20, $21,
       $22, $23
     ) RETURNING id`,
    [
      fields.title,
      fields.subtitle,
      slug,
      fields.summary,
      fields.contentHtml,
      fields.heroImageUrl,
      fields.heroImageAlt,
      fields.heroImageCaption,
      fields.heroImageCredit,
      fields.categoryId,
      user.id,
      fields.byline,
      fields.tags,
      status,
      fields.isBreaking,
      fields.isFeatured,
      fields.isLead,
      fields.isExclusive,
      readingTime,
      fields.seoTitle,
      fields.seoDescription,
      publishedAt,
      scheduledAt,
    ],
  );
  if (!inserted) throw new ArticleWriteError("সংবাদ সংরক্ষণ করা যায়নি।", 500);

  await recordRevision(inserted.id, user.id, {
    note: "create",
    action,
    status,
    title: fields.title,
    slug,
  });

  const article = await getAdminArticleById(inserted.id);
  if (!article) throw new ArticleWriteError("সংবাদ সংরক্ষণ করা যায়নি।", 500);
  return article;
}

export async function updateArticleFromBody(
  user: AuthUser,
  id: number,
  body: Record<string, unknown>,
): Promise<Article> {
  const existing = await getAdminArticleById(id);
  if (!existing) throw new ArticleWriteError("সংবাদ পাওয়া যায়নি।", 404);

  const action = (
    typeof body.action === "string" ? body.action : "draft"
  ) as ArticleAction;
  if (!ACTIONS.includes(action)) {
    throw new ArticleWriteError("অবৈধ কাজের অনুরোধ।", 400);
  }
  assertPermissions(user, action, existing);

  const fields = await resolveFields(body, user, existing);
  const { status, publishedAt, scheduledAt } = resolveStatus(action, body, existing);
  assertPublishable(fields, status);
  const slug = await nextSlug(body, fields.title, existing);
  const readingTime = estimateReadingTime(
    `${fields.title} ${fields.summary ?? ""} ${fields.contentHtml}`,
  );

  await query(
    `UPDATE articles SET
       title = $1,
       subtitle = $2,
       slug = $3,
       summary = $4,
       content_html = $5,
       hero_image_url = $6,
       hero_image_alt = $7,
       hero_image_caption = $8,
       hero_image_credit = $9,
       category_id = $10,
       byline = $11,
       tags = $12,
       status = $13,
       is_breaking = $14,
       is_featured = $15,
       is_lead = $16,
       is_exclusive = $17,
       reading_time = $18,
       seo_title = $19,
       seo_description = $20,
       published_at = $21,
       scheduled_at = $22,
       updated_at = NOW()
     WHERE id = $23`,
    [
      fields.title,
      fields.subtitle,
      slug,
      fields.summary,
      fields.contentHtml,
      fields.heroImageUrl,
      fields.heroImageAlt,
      fields.heroImageCaption,
      fields.heroImageCredit,
      fields.categoryId,
      fields.byline,
      fields.tags,
      status,
      fields.isBreaking,
      fields.isFeatured,
      fields.isLead,
      fields.isExclusive,
      readingTime,
      fields.seoTitle,
      fields.seoDescription,
      publishedAt,
      scheduledAt,
      id,
    ],
  );

  await recordRevision(id, user.id, {
    note: "update",
    action,
    status,
    title: fields.title,
    slug,
  });

  const article = await getAdminArticleById(id);
  if (!article) throw new ArticleWriteError("সংবাদ সংরক্ষণ করা যায়নি।", 500);
  return article;
}
