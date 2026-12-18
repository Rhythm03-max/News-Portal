import type { Metadata } from "next";
import ArticleCard from "@/components/reader/ArticleCard";
import Pagination from "@/components/reader/Pagination";
import { getLatestPage } from "@/lib/articles";
import { formatBanglaNumber } from "@/lib/format";
import { parsePage } from "@/lib/params";

export const metadata: Metadata = {
  title: "সর্বশেষ সংবাদ",
  description:
    "খবরপত্রে প্রকাশিত সর্বশেষ সংবাদ ও হালনাগাদ খবর। বাংলাদেশ ও বিশ্বের গুরুত্বপূর্ণ ঘটনা এক জায়গায়।",
};

export default async function LatestPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string | string[] }>;
}) {
  const params = await searchParams;
  const page = parsePage(params.page);
  const result = await getLatestPage(page, 12);

  return (
    <div className="news-container py-8">
      <header className="border-b border-line pb-5">
        <div className="flex items-center gap-2.5">
          <span className="h-7 w-1.5 shrink-0 rounded-sm bg-brand" />
          <h1 className="font-serif text-3xl font-extrabold text-ink sm:text-4xl">
            সর্বশেষ সংবাদ
          </h1>
        </div>
        <p className="mt-2 text-sm text-muted">
          মোট {formatBanglaNumber(result.total)}টি সংবাদ প্রকাশিত হয়েছে
        </p>
      </header>

      {result.articles.length === 0 ? (
        <div className="mt-10 rounded-xl border border-dashed border-line bg-white p-10 text-center">
          <p className="font-serif text-xl font-bold text-ink">
            এখনো কোনো সংবাদ প্রকাশিত হয়নি
          </p>
          <p className="mt-2 text-sm text-muted">
            শীঘ্রই নতুন সংবাদ প্রকাশিত হবে।
          </p>
        </div>
      ) : (
        <>
          <div className="mt-8 grid gap-x-6 gap-y-9 sm:grid-cols-2 lg:grid-cols-3">
            {result.articles.map((article, index) => (
              <ArticleCard
                key={article.id}
                article={article}
                variant="featured"
                eager={page === 1 && index < 3}
              />
            ))}
          </div>
          <Pagination
            page={result.page}
            totalPages={result.totalPages}
            basePath="/latest"
          />
        </>
      )}
    </div>
  );
}
