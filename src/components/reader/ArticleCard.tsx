import Link from "next/link";
import { formatRelativeBn } from "@/lib/format";
import type { Article } from "@/lib/types";

export type ArticleCardVariant =
  | "hero"
  | "section"
  | "featured"
  | "horizontal"
  | "compact";

function CoverImage({
  article,
  eager = false,
  className = "",
}: {
  article: Article;
  eager?: boolean;
  className?: string;
}) {
  if (!article.heroImageUrl) {
    return (
      <div
        className={`bg-gradient-to-br from-stone-200 to-stone-300 ${className}`}
        aria-hidden="true"
      />
    );
  }
  return (
    <img
      src={article.heroImageUrl}
      alt={article.heroImageAlt || article.title}
      loading={eager ? "eager" : "lazy"}
      decoding="async"
      className={`h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03] ${className}`}
    />
  );
}

export function CategoryKicker({ article }: { article: Article }) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Link
        href={`/category/${article.categorySlug}`}
        className="text-[11px] font-bold uppercase tracking-wide text-brand hover:text-brand-dark"
      >
        {article.categoryName}
      </Link>
      {article.isExclusive ? (
        <span className="rounded-sm bg-brand px-1.5 py-0.5 text-[10px] font-bold leading-none text-white">
          এক্সক্লুসিভ
        </span>
      ) : null}
      {article.isBreaking ? (
        <span className="rounded-sm bg-brand-soft px-1.5 py-0.5 text-[10px] font-bold leading-none text-brand">
          ব্রেকিং
        </span>
      ) : null}
    </div>
  );
}

function ArticleMeta({
  article,
  showAuthor = true,
  className = "",
}: {
  article: Article;
  showAuthor?: boolean;
  className?: string;
}) {
  return (
    <div
      className={`flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted ${className}`}
    >
      <time dateTime={article.publishedAt ?? undefined}>
        {formatRelativeBn(article.publishedAt)}
      </time>
      {showAuthor ? (
        <>
          <span aria-hidden="true">•</span>
          {article.authorId ? (
            <Link
              href={`/author/${article.authorId}`}
              className="transition-colors hover:text-brand"
            >
              {article.authorName}
            </Link>
          ) : (
            <span>{article.authorName}</span>
          )}
        </>
      ) : null}
    </div>
  );
}

interface ArticleCardProps {
  article: Article;
  variant?: ArticleCardVariant;
  eager?: boolean;
  showCategory?: boolean;
  className?: string;
}

export default function ArticleCard({
  article,
  variant = "featured",
  eager = false,
  showCategory = true,
  className = "",
}: ArticleCardProps) {
  const href = `/article/${article.slug}`;

  if (variant === "hero") {
    return (
      <article className={`group ${className}`}>
        <Link
          href={href}
          className="block overflow-hidden rounded-xl bg-stone-200"
          aria-label={article.title}
        >
          <div className="aspect-[16/10] w-full">
            <CoverImage article={article} eager={eager} />
          </div>
        </Link>
        <div className="mt-5">
          {showCategory ? <CategoryKicker article={article} /> : null}
          <Link href={href} className="mt-2 block">
            <h2 className="font-serif text-[1.7rem] font-bold leading-[1.4] text-ink transition-colors group-hover:text-brand sm:text-[2rem] lg:text-[2.35rem] lg:leading-[1.38]">
              {article.title}
            </h2>
          </Link>
          {article.summary ? (
            <p className="mt-3 text-[15px] leading-8 text-muted sm:text-base">
              {article.summary}
            </p>
          ) : null}
          <ArticleMeta article={article} className="mt-4" />
        </div>
      </article>
    );
  }

  if (variant === "section") {
    return (
      <article className={`group ${className}`}>
        <Link
          href={href}
          className="block overflow-hidden rounded-xl bg-stone-200"
          aria-label={article.title}
        >
          <div className="aspect-[16/9] w-full">
            <CoverImage article={article} eager={eager} />
          </div>
        </Link>
        <div className="mt-4">
          {showCategory ? <CategoryKicker article={article} /> : null}
          <Link href={href} className="mt-1.5 block">
            <h3 className="font-serif text-xl font-bold leading-[1.5] text-ink transition-colors group-hover:text-brand sm:text-2xl">
              {article.title}
            </h3>
          </Link>
          {article.summary ? (
            <p className="mt-2.5 line-clamp-2 text-sm leading-8 text-muted">
              {article.summary}
            </p>
          ) : null}
          <ArticleMeta article={article} className="mt-3" />
        </div>
      </article>
    );
  }

  if (variant === "horizontal") {
    return (
      <article
        className={`group flex items-start gap-3 sm:gap-4 ${className}`}
      >
        <div className="min-w-0 flex-1">
          {showCategory ? <CategoryKicker article={article} /> : null}
          <Link href={href} className="mt-1.5 block">
            <h3 className="font-serif text-[15px] font-bold leading-[1.55] text-ink transition-colors group-hover:text-brand sm:text-base">
              {article.title}
            </h3>
          </Link>
          <ArticleMeta article={article} className="mt-2" showAuthor={false} />
        </div>
        {article.heroImageUrl ? (
          <Link
            href={href}
            tabIndex={-1}
            aria-hidden="true"
            className="block w-24 shrink-0 overflow-hidden rounded-lg bg-stone-200 sm:w-32"
          >
            <div className="aspect-[4/3] w-full">
              <CoverImage article={article} />
            </div>
          </Link>
        ) : null}
      </article>
    );
  }

  if (variant === "compact") {
    return (
      <article className={`group ${className}`}>
        {showCategory ? <CategoryKicker article={article} /> : null}
        <Link href={href} className="mt-1 block">
          <h3 className="text-[15px] font-medium leading-[1.65] text-ink transition-colors group-hover:text-brand">
            {article.title}
          </h3>
        </Link>
        <ArticleMeta
          article={article}
          showAuthor={false}
          className="mt-1.5 !text-[11px]"
        />
      </article>
    );
  }

  return (
    <article className={`group ${className}`}>
      {article.heroImageUrl ? (
        <Link
          href={href}
          className="block overflow-hidden rounded-lg bg-stone-200"
          aria-label={article.title}
        >
          <div className="aspect-[16/9] w-full">
            <CoverImage article={article} eager={eager} />
          </div>
        </Link>
      ) : null}
      <div className="mt-3">
        {showCategory ? <CategoryKicker article={article} /> : null}
        <Link href={href} className="mt-1.5 block">
          <h3 className="font-serif text-base font-bold leading-[1.55] text-ink transition-colors group-hover:text-brand sm:text-[17px]">
            {article.title}
          </h3>
        </Link>
        {article.summary ? (
          <p className="mt-2 line-clamp-2 text-[13px] leading-7 text-muted">
            {article.summary}
          </p>
        ) : null}
        <ArticleMeta
          article={article}
          showAuthor={false}
          className="mt-2.5 !text-[11px]"
        />
      </div>
    </article>
  );
}
