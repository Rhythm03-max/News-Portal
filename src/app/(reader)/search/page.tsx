import type { Metadata } from "next";
import Link from "next/link";
import { Search } from "lucide-react";
import ArticleCard from "@/components/reader/ArticleCard";
import { searchArticles } from "@/lib/articles";
import { getCategoryTree } from "@/lib/categories";
import { formatBanglaNumber } from "@/lib/format";
import { firstParam } from "@/lib/params";

export const metadata: Metadata = {
  title: "অনুসন্ধান",
  description: "খবরপত্রে প্রকাশিত সংবাদ, প্রতিবেদন ও বিষয় অনুসন্ধান করুন।",
};

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string | string[] }>;
}) {
  const params = await searchParams;
  const q = firstParam(params.q).trim();
  const [results, categories] = await Promise.all([
    searchArticles(q),
    getCategoryTree(),
  ]);

  return (
    <div className="news-container py-8">
      <header className="border-b border-line pb-5">
        <div className="flex items-center gap-2.5">
          <span className="h-7 w-1.5 shrink-0 rounded-sm bg-brand" />
          <h1 className="font-serif text-3xl font-extrabold text-ink sm:text-4xl">
            সংবাদ অনুসন্ধান
          </h1>
        </div>
        <p className="mt-2 text-sm text-muted">
          শিরোনাম, সারসংক্ষেপ, বিভাগ বা ট্যাগ দিয়ে খবর খুঁজুন।
        </p>
      </header>

      <form
        action="/search"
        method="get"
        role="search"
        className="mt-6 flex max-w-2xl items-center overflow-hidden rounded-xl border border-line bg-white shadow-sm focus-within:border-brand/60 focus-within:ring-2 focus-within:ring-brand/10"
      >
        <input
          type="search"
          name="q"
          defaultValue={q}
          placeholder="যেমন: নির্বাচন, জলবায়ু, ক্রিকেট..."
          aria-label="অনুসন্ধানের শব্দ"
          className="min-w-0 flex-1 bg-transparent px-4 py-3 text-sm text-ink outline-none placeholder:text-muted/70"
        />
        <button
          type="submit"
          className="inline-flex h-12 shrink-0 items-center gap-2 bg-brand px-5 text-sm font-semibold text-white transition-colors hover:bg-brand-dark"
        >
          <Search className="h-4 w-4" />
          খুঁজুন
        </button>
      </form>

      {!q ? (
        <section className="mt-10">
          <h2 className="text-sm font-semibold text-ink">
            জনপ্রিয় বিষয়গুলো দেখুন
          </h2>
          <div className="mt-4 flex flex-wrap gap-2">
            {["নির্বাচন", "জলবায়ু", "ক্রিকেট", "প্রযুক্তি", "রপ্তানি", "স্বাস্থ্য"].map(
              (topic) => (
                <Link
                  key={topic}
                  href={`/search?q=${encodeURIComponent(topic)}`}
                  className="rounded-full border border-line bg-white px-4 py-1.5 text-sm text-ink transition-colors hover:border-brand hover:text-brand"
                >
                  {topic}
                </Link>
              ),
            )}
          </div>
          <h2 className="mt-8 text-sm font-semibold text-ink">
            বিভাগ অনুযায়ী খুঁজুন
          </h2>
          <div className="mt-4 flex flex-wrap gap-2">
            {categories.map((category) => (
              <Link
                key={category.id}
                href={`/category/${category.slug}`}
                className="rounded-full border border-line bg-white px-4 py-1.5 text-sm text-ink transition-colors hover:border-brand hover:text-brand"
              >
                {category.name}
              </Link>
            ))}
          </div>
        </section>
      ) : (
        <section className="mt-8">
          <p className="text-sm text-muted">
            “<span className="font-semibold text-ink">{q}</span>” জন্য{" "}
            {formatBanglaNumber(results.length)}টি ফলাফল পাওয়া গেছে
          </p>

          {results.length === 0 ? (
            <div className="mt-8 rounded-xl border border-dashed border-line bg-white p-10 text-center">
              <p className="font-serif text-xl font-bold text-ink">
                কোনো সংবাদ পাওয়া যায়নি
              </p>
              <p className="mt-2 text-sm text-muted">
                অন্য শব্দ দিয়ে অনুসন্ধান করুন বা বিভাগ অনুযায়ী খুঁজুন।
              </p>
              <Link
                href="/latest"
                className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-brand hover:text-brand-dark"
              >
                সর্বশেষ সংবাদ দেখুন <span aria-hidden="true">→</span>
              </Link>
            </div>
          ) : (
            <div className="mt-6 grid gap-x-6 gap-y-9 sm:grid-cols-2 lg:grid-cols-3">
              {results.map((article) => (
                <ArticleCard
                  key={article.id}
                  article={article}
                  variant="featured"
                />
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
