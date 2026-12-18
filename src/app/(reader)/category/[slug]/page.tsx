import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import ArticleCard from "@/components/reader/ArticleCard";
import Pagination from "@/components/reader/Pagination";
import { getCategoryArticles } from "@/lib/articles";
import { getCategoryContext } from "@/lib/categories";
import { formatBanglaNumber } from "@/lib/format";
import { parsePage } from "@/lib/params";

interface CategoryPageProps {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ page?: string | string[] }>;
}

export async function generateMetadata({
  params,
}: CategoryPageProps): Promise<Metadata> {
  const { slug } = await params;
  const context = await getCategoryContext(slug);
  if (!context || !context.category.isActive) {
    return { title: "বিভাগ পাওয়া যায়নি" };
  }
  return {
    title: context.category.name,
    description:
      context.category.description ||
      `${context.category.name} বিভাগের সর্বশেষ ও গুরুত্বপূর্ণ সংবাদ।`,
  };
}

export default async function CategoryPage({
  params,
  searchParams,
}: CategoryPageProps) {
  const { slug } = await params;
  const search = await searchParams;
  const page = parsePage(search.page);

  const context = await getCategoryContext(slug);
  if (!context || !context.category.isActive) notFound();

  const result = await getCategoryArticles(context.scopeIds, page, 10);
  const { category, parent, children } = context;

  const first = result.articles[0];
  const rest = result.articles.slice(1);
  const showLeadLayout = page === 1 && Boolean(first);

  return (
    <div className="news-container py-8">
      <nav
        aria-label="ব্রেডক্রাম্ব"
        className="flex flex-wrap items-center gap-1.5 text-xs text-muted"
      >
        <Link href="/" className="transition-colors hover:text-brand">
          প্রচ্ছদ
        </Link>
        {parent ? (
          <>
            <span aria-hidden="true">/</span>
            <Link
              href={`/category/${parent.slug}`}
              className="transition-colors hover:text-brand"
            >
              {parent.name}
            </Link>
          </>
        ) : null}
        <span aria-hidden="true">/</span>
        <span className="text-ink">{category.name}</span>
      </nav>

      <header className="mt-4 border-b border-line pb-5">
        <div className="flex items-center gap-2.5">
          <span className="h-7 w-1.5 shrink-0 rounded-sm bg-brand" />
          <h1 className="font-serif text-3xl font-extrabold text-ink sm:text-4xl">
            {category.name}
          </h1>
        </div>
        {category.description ? (
          <p className="mt-2 max-w-2xl text-sm leading-7 text-muted">
            {category.description}
          </p>
        ) : null}
        <p className="mt-2 text-xs text-muted">
          মোট {formatBanglaNumber(result.total)}টি সংবাদ
        </p>

        {children.length > 0 ? (
          <div className="mt-4 flex flex-wrap gap-2">
            {children.map((child) => (
              <Link
                key={child.id}
                href={`/category/${child.slug}`}
                className="rounded-full border border-line bg-white px-3.5 py-1.5 text-xs font-medium text-ink transition-colors hover:border-brand hover:text-brand"
              >
                {child.name}
              </Link>
            ))}
          </div>
        ) : null}
      </header>

      {result.articles.length === 0 ? (
        <div className="mt-10 rounded-xl border border-dashed border-line bg-white p-10 text-center">
          <p className="font-serif text-xl font-bold text-ink">
            এই বিভাগে এখনো কোনো সংবাদ প্রকাশিত হয়নি
          </p>
          <p className="mt-2 text-sm text-muted">
            শীঘ্রই এখানে নতুন সংবাদ যুক্ত হবে।
          </p>
        </div>
      ) : showLeadLayout && first ? (
        <>
          <div className="mt-8 grid gap-8 lg:grid-cols-12">
            <div className="lg:col-span-8">
              <ArticleCard article={first} variant="hero" eager />
            </div>
            {rest.length > 0 ? (
              <aside className="lg:col-span-4">
                <div className="rounded-xl border border-line bg-white p-5 shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
                  <header className="flex items-center gap-2 border-b-2 border-ink pb-2.5">
                    <span className="h-5 w-1.5 shrink-0 rounded-sm bg-brand" />
                    <h2 className="font-serif text-xl font-bold text-ink">
                      আরও খবর
                    </h2>
                  </header>
                  <div className="divide-y divide-line">
                    {rest.slice(0, 4).map((article) => (
                      <ArticleCard
                        key={article.id}
                        article={article}
                        variant="horizontal"
                        showCategory={false}
                        className="py-4 last:pb-0"
                      />
                    ))}
                  </div>
                </div>
              </aside>
            ) : null}
          </div>

          {rest.length > 4 ? (
            <div className="mt-10 grid gap-x-6 gap-y-9 border-t border-line pt-8 sm:grid-cols-2 lg:grid-cols-3">
              {rest.slice(4).map((article) => (
                <ArticleCard
                  key={article.id}
                  article={article}
                  variant="featured"
                />
              ))}
            </div>
          ) : null}

          <Pagination
            page={result.page}
            totalPages={result.totalPages}
            basePath={`/category/${category.slug}`}
          />
        </>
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
            basePath={`/category/${category.slug}`}
          />
        </>
      )}
    </div>
  );
}
