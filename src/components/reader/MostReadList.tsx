import Link from "next/link";
import { formatBanglaNumber, formatRelativeBn } from "@/lib/format";
import type { Article } from "@/lib/types";

interface MostReadListProps {
  articles: Article[];
  title?: string;
  className?: string;
}

export default function MostReadList({
  articles,
  title = "সর্বাধিক পঠিত",
  className = "",
}: MostReadListProps) {
  if (articles.length === 0) return null;

  return (
    <section
      className={`rounded-xl border border-line bg-white p-5 shadow-[0_1px_2px_rgba(0,0,0,0.03)] ${className}`}
    >
      <header className="flex items-center gap-2 border-b-2 border-ink pb-2.5">
        <span className="h-5 w-1.5 shrink-0 rounded-sm bg-brand" />
        <h2 className="font-serif text-xl font-bold text-ink">{title}</h2>
      </header>
      <ol className="mt-3 divide-y divide-line">
        {articles.map((article, index) => (
          <li
            key={article.id}
            className="flex items-start gap-3 py-3.5 first:pt-2 last:pb-0"
          >
            <span className="w-8 shrink-0 font-serif text-[26px] font-extrabold leading-none text-brand/25">
              {formatBanglaNumber(index + 1).padStart(2, "০")}
            </span>
            <div className="min-w-0">
              <Link
                href={`/article/${article.slug}`}
                className="text-sm font-medium leading-[1.65] text-ink transition-colors hover:text-brand"
              >
                {article.title}
              </Link>
              <p className="mt-1.5 text-[11px] text-muted">
                {article.categoryName} • {formatRelativeBn(article.publishedAt)}
              </p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
