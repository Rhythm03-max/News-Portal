import type { Metadata } from "next";
import Link from "next/link";
import ArticleCard from "@/components/reader/ArticleCard";
import Pagination from "@/components/reader/Pagination";
import { getTagArticles } from "@/lib/articles";
import { formatBanglaNumber } from "@/lib/format";
import { parsePage, safeDecode } from "@/lib/params";

interface TagPageProps {
  params: Promise<{ tag: string }>;
  searchParams: Promise<{ page?: string | string[] }>;
}

export async function generateMetadata({
  params,
}: TagPageProps): Promise<Metadata> {
  const { tag } = await params;
  const decoded = safeDecode(tag);
  return {
    title: `#${decoded}`,
    description: `“${decoded}” বিষয়ক সর্বশেষ সংবাদ ও প্রতিবেদন।`,
  };
}

export default async function TagPage({ params, searchParams }: TagPageProps) {
  const { tag: rawTag } = await params;
  const tag = safeDecode(rawTag);
  const search = await searchParams;
  const page = parsePage(search.page);
  const result = await getTagArticles(tag, page, 10);

  return (
    <div className="news-container py-8">
      <nav
        aria-label="ব্রেডক্রাম্ব"
        className="flex flex-wrap items-center gap-1.5 text-xs text-muted"
      >
        <Link href="/" className="transition-colors hover:text-brand">
          প্রচ্ছদ
        </Link>
        <span aria-hidden="true">/</span>
        <span className="text-ink">ট্যাগ</span>
      </nav>

      <header className="mt-4 border-b border-line pb-5">
        <div className="flex items-center gap-2.5">
          <span className="h-7 w-1.5 shrink-0 rounded-sm bg-brand" />
          <h1 className="font-serif text-3xl font-extrabold text-ink sm:text-4xl">
            #{tag}
          </h1>
        </div>
        <p className="mt-2 text-sm text-muted">
          এই বিষয়ক মোট {formatBanglaNumber(result.total)}টি সংবাদ
        </p>
      </header>

      {result.articles.length === 0 ? (
        <div className="mt-10 rounded-xl border border-dashed border-line bg-white p-10 text-center">
          <p className="font-serif text-xl font-bold text-ink">
            এই ট্যাগে কোনো সংবাদ পাওয়া যায়নি
          </p>
          <Link
            href="/latest"
            className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-brand hover:text-brand-dark"
          >
            সর্বশেষ সংবাদ দেখুন <span aria-hidden="true">→</span>
          </Link>
        </div>
      ) : (
        <>
          <div className="mt-8 grid gap-x-6 gap-y-9 sm:grid-cols-2 lg:grid-cols-3">
            {result.articles.map((article) => (
              <ArticleCard
                key={article.id}
                article={article}
                variant="featured"
              />
            ))}
          </div>
          <Pagination
            page={result.page}
            totalPages={result.totalPages}
            basePath={`/tag/${encodeURIComponent(tag)}`}
          />
        </>
      )}
    </div>
  );
}
