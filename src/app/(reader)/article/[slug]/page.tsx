import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import ArticleCard from "@/components/reader/ArticleCard";
import MostReadList from "@/components/reader/MostReadList";
import SectionHeader from "@/components/reader/SectionHeader";
import ShareBar from "@/components/reader/ShareBar";
import ViewTracker from "@/components/reader/ViewTracker";
import {
  getArticleBySlug,
  getAuthorById,
  getMostRead,
  getRelatedArticles,
} from "@/lib/articles";
import { formatBanglaNumber, formatDateTimeBn } from "@/lib/format";
import { SITE_DEFAULTS, getSiteUrl } from "@/lib/site";
import { ROLE_LABELS, type Role } from "@/lib/types";

interface ArticlePageProps {
  params: Promise<{ slug: string }>;
}

function absoluteUrl(path: string | null | undefined): string | undefined {
  if (!path) return undefined;
  if (/^https?:\/\//i.test(path)) return path;
  return `${getSiteUrl()}${path.startsWith("/") ? "" : "/"}${path}`;
}

export async function generateMetadata({
  params,
}: ArticlePageProps): Promise<Metadata> {
  const { slug } = await params;
  const article = await getArticleBySlug(slug);
  if (!article) {
    return { title: "সংবাদ পাওয়া যায়নি" };
  }

  const title = article.seoTitle || article.title;
  const description = article.seoDescription || article.summary || undefined;
  const image = absoluteUrl(article.heroImageUrl);
  const url = `/article/${article.slug}`;
  const images = image
    ? [
        {
          url: image,
          width: 1200,
          height: 675,
          alt: article.heroImageAlt || article.title,
        },
      ]
    : undefined;

  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: {
      type: "article",
      title,
      description,
      url,
      siteName: SITE_DEFAULTS.siteName,
      locale: "bn_BD",
      publishedTime: article.publishedAt ?? undefined,
      modifiedTime: article.updatedAt,
      section: article.categoryName,
      tags: article.tags,
      images,
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: image ? [image] : undefined,
    },
  };
}

export default async function ArticlePage({ params }: ArticlePageProps) {
  const { slug } = await params;
  const article = await getArticleBySlug(slug);
  if (!article) notFound();

  const [related, mostRead, author] = await Promise.all([
    getRelatedArticles(article, 4),
    getMostRead(5),
    article.authorId
      ? getAuthorById(article.authorId)
      : Promise.resolve(null),
  ]);

  const articleUrl = `${getSiteUrl()}/article/${article.slug}`;
  const imageUrl = absoluteUrl(article.heroImageUrl);
  const displayByline = article.byline?.trim() || article.authorName;
  const publishedAt = article.publishedAt ?? article.createdAt;

  const newsArticleLd = {
    "@context": "https://schema.org",
    "@type": "NewsArticle",
    headline: article.title,
    description: article.summary ?? article.seoDescription ?? undefined,
    image: imageUrl ? [imageUrl] : undefined,
    datePublished: publishedAt,
    dateModified: article.updatedAt,
    author: [
      {
        "@type": "Person",
        name: displayByline,
        ...(article.authorId && !article.byline
          ? { url: `${getSiteUrl()}/author/${article.authorId}` }
          : {}),
      },
    ],
    publisher: {
      "@type": "NewsMediaOrganization",
      name: SITE_DEFAULTS.siteName,
      url: getSiteUrl(),
    },
    mainEntityOfPage: {
      "@type": "WebPage",
      "@id": articleUrl,
    },
    articleSection: article.categoryName,
    inLanguage: "bn-BD",
    isAccessibleForFree: true,
    keywords: article.tags.join(", ") || undefined,
  };

  const breadcrumbLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      {
        "@type": "ListItem",
        position: 1,
        name: "প্রচ্ছদ",
        item: getSiteUrl(),
      },
      ...(article.parentCategorySlug
        ? [
            {
              "@type": "ListItem",
              position: 2,
              name: article.parentCategoryName,
              item: `${getSiteUrl()}/category/${article.parentCategorySlug}`,
            },
          ]
        : []),
      {
        "@type": "ListItem",
        position: article.parentCategorySlug ? 3 : 2,
        name: article.categoryName,
        item: `${getSiteUrl()}/category/${article.categorySlug}`,
      },
      {
        "@type": "ListItem",
        position: article.parentCategorySlug ? 4 : 3,
        name: article.title,
        item: articleUrl,
      },
    ],
  };

  const jsonLd = JSON.stringify({ "@context": "https://schema.org", "@graph": [newsArticleLd, breadcrumbLd] }).replace(
    /</g,
    "\\u003c",
  );

  const authorInitial = displayByline.trim().charAt(0) || "খ";
  const authorRole = author
    ? (ROLE_LABELS[author.role as Role] ?? "সাংবাদিক")
    : "সাংবাদিক";

  return (
    <div className="news-container py-6 lg:py-8">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLd }}
      />
      <ViewTracker articleId={article.id} />

      <nav
        aria-label="ব্রেডক্রাম্ব"
        className="flex flex-wrap items-center gap-1.5 text-xs text-muted"
      >
        <Link href="/" className="transition-colors hover:text-brand">
          প্রচ্ছদ
        </Link>
        {article.parentCategorySlug ? (
          <>
            <span aria-hidden="true">/</span>
            <Link
              href={`/category/${article.parentCategorySlug}`}
              className="transition-colors hover:text-brand"
            >
              {article.parentCategoryName}
            </Link>
          </>
        ) : null}
        <span aria-hidden="true">/</span>
        <Link
          href={`/category/${article.categorySlug}`}
          className="transition-colors hover:text-brand"
        >
          {article.categoryName}
        </Link>
      </nav>

      <article className="mt-5">
        <header>
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href={`/category/${article.categorySlug}`}
              className="rounded-sm bg-brand px-2.5 py-1 text-xs font-bold text-white transition-colors hover:bg-brand-dark"
            >
              {article.categoryName}
            </Link>
            {article.isExclusive ? (
              <span className="rounded-sm border border-brand px-2.5 py-1 text-xs font-bold text-brand">
                এক্সক্লুসিভ
              </span>
            ) : null}
            {article.isBreaking ? (
              <span className="rounded-sm bg-ink px-2.5 py-1 text-xs font-bold text-white">
                ব্রেকিং
              </span>
            ) : null}
          </div>

          <h1 className="mt-4 font-serif text-[1.85rem] font-extrabold leading-[1.42] text-ink sm:text-4xl lg:text-[2.75rem] lg:leading-[1.4]">
            {article.title}
          </h1>

          {article.subtitle ? (
            <p className="mt-4 font-serif text-lg font-medium leading-[1.8] text-muted sm:text-xl">
              {article.subtitle}
            </p>
          ) : null}

          <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-y border-line py-3.5">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-xs text-muted">
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-brand/10 font-serif text-sm font-bold text-brand">
                {authorInitial}
              </span>
              {article.byline ? (
                <span className="font-semibold text-ink">{article.byline}</span>
              ) : article.authorId ? (
                <Link
                  href={`/author/${article.authorId}`}
                  className="font-semibold text-ink transition-colors hover:text-brand"
                >
                  {article.authorName}
                </Link>
              ) : (
                <span className="font-semibold text-ink">
                  {article.authorName}
                </span>
              )}
              <span aria-hidden="true">•</span>
              <time dateTime={publishedAt}>{formatDateTimeBn(publishedAt)}</time>
              <span aria-hidden="true">•</span>
              <span>
                পড়তে সময় লাগবে {formatBanglaNumber(article.readingTime)} মিনিট
              </span>
            </div>
            <div className="hidden sm:block">
              <ShareBar title={article.title} url={articleUrl} />
            </div>
          </div>
        </header>

        {article.heroImageUrl ? (
          <figure className="mt-6">
            <div className="overflow-hidden rounded-xl border border-line bg-stone-200">
              <img
                src={article.heroImageUrl}
                alt={article.heroImageAlt || article.title}
                loading="eager"
                decoding="async"
                className="max-h-[600px] w-full object-cover"
              />
            </div>
            {article.heroImageCaption || article.heroImageCredit ? (
              <figcaption className="mt-2 flex flex-wrap justify-between gap-2 text-xs leading-6 text-muted">
                <span>{article.heroImageCaption}</span>
                {article.heroImageCredit ? (
                  <span>ছবি: {article.heroImageCredit}</span>
                ) : null}
              </figcaption>
            ) : null}
          </figure>
        ) : null}

        <div className="mt-8 grid gap-10 lg:grid-cols-12">
          <div className="min-w-0 lg:col-span-8">
            <div className="block sm:hidden">
              <ShareBar title={article.title} url={articleUrl} />
            </div>

            {article.summary ? (
              <p className="font-medium text-[1.1rem] leading-[1.95] text-ink/90 sm:text-[1.15rem]">
                {article.summary}
              </p>
            ) : null}

            <div
              className="article-body mt-5"
              dangerouslySetInnerHTML={{ __html: article.contentHtml }}
            />

            {article.tags.length > 0 ? (
              <div className="mt-8 flex flex-wrap items-center gap-2 border-t border-line pt-5">
                <span className="text-xs font-semibold text-muted">ট্যাগ:</span>
                {article.tags.map((tag) => (
                  <Link
                    key={tag}
                    href={`/tag/${encodeURIComponent(tag)}`}
                    className="rounded-full border border-line bg-white px-3 py-1 text-xs text-ink transition-colors hover:border-brand hover:text-brand"
                  >
                    #{tag}
                  </Link>
                ))}
              </div>
            ) : null}

            <div className="mt-6 flex justify-center border-t border-line pt-5">
              <ShareBar title={article.title} url={articleUrl} />
            </div>

            <div className="mt-8 rounded-xl border border-line bg-white p-5">
              <div className="flex items-start gap-4">
                <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-brand/10 font-serif text-xl font-extrabold text-brand">
                  {authorInitial}
                </div>
                <div className="min-w-0">
                  <p className="text-[11px] font-bold uppercase tracking-wide text-brand">
                    {article.byline ? "লেখক" : authorRole}
                  </p>
                  {!article.byline && article.authorId ? (
                    <Link
                      href={`/author/${article.authorId}`}
                      className="mt-0.5 block font-serif text-lg font-bold text-ink transition-colors hover:text-brand"
                    >
                      {article.authorName}
                    </Link>
                  ) : (
                    <p className="mt-0.5 font-serif text-lg font-bold text-ink">
                      {displayByline}
                    </p>
                  )}
                  {author?.bio && !article.byline ? (
                    <p className="mt-1.5 text-sm leading-7 text-muted">
                      {author.bio}
                    </p>
                  ) : null}
                  {article.authorId && !article.byline ? (
                    <Link
                      href={`/author/${article.authorId}`}
                      className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-brand hover:text-brand-dark"
                    >
                      লেখকের সব সংবাদ
                      <span aria-hidden="true">→</span>
                    </Link>
                  ) : null}
                </div>
              </div>
            </div>
          </div>

          <aside className="space-y-6 lg:col-span-4">
            <MostReadList articles={mostRead} />
            <section className="rounded-xl border border-line bg-white p-5">
              <h2 className="font-serif text-lg font-bold text-ink">
                খবরপত্রের খবর সবার আগে
              </h2>
              <p className="mt-2 text-sm leading-7 text-muted">
                আরএসএস রিডারে যুক্ত করে সর্বশেষ সংবাদ পান সরাসরি।
              </p>
              <Link
                href="/rss.xml"
                className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-ink px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-brand"
              >
                আরএসএস ফিড দেখুন
                <span aria-hidden="true">→</span>
              </Link>
            </section>
          </aside>
        </div>
      </article>

      {related.length > 0 ? (
        <section className="mt-14 border-t border-line pt-8">
          <SectionHeader title="সম্পর্কিত সংবাদ" />
          <div className="mt-6 grid gap-x-6 gap-y-9 sm:grid-cols-2 lg:grid-cols-4">
            {related.map((item) => (
              <ArticleCard key={item.id} article={item} variant="featured" />
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}
