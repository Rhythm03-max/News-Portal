import type { Metadata } from "next";
import Link from "next/link";
import ArticleCard from "@/components/reader/ArticleCard";
import MostReadList from "@/components/reader/MostReadList";
import SectionHeader from "@/components/reader/SectionHeader";
import { getHomeData } from "@/lib/articles";
import { getCategoryTree } from "@/lib/categories";
import { formatBanglaNumber } from "@/lib/format";

export const metadata: Metadata = {
  title: {
    absolute: "খবরপত্র | সত্যের সন্ধানে, প্রতি মুহূর্তে",
  },
  description:
    "খবরপত্র — বাংলাদেশ ও বিশ্বের সর্বশেষ সংবাদ, রাজনীতি, অর্থনীতি, খেলা, বিনোদন, প্রযুক্তি ও মতামত এক জায়গায়।",
};

export default async function HomePage() {
  const [data, categories] = await Promise.all([
    getHomeData(),
    getCategoryTree(),
  ]);

  const { lead, secondary, latest, sections, mostRead, totalPublished } = data;
  const featureSections = sections.filter((section) => section.items.length > 0);

  if (!lead) {
    return (
      <div className="news-container py-16 text-center">
        <h1 className="font-serif text-3xl font-bold text-ink">
          এখনো কোনো সংবাদ প্রকাশিত হয়নি
        </h1>
        <p className="mt-3 text-sm text-muted">
          প্রথম সংবাদ প্রকাশ করতে কর্মী পোর্টালে প্রবেশ করুন।
        </p>
        <Link
          href="/admin"
          className="mt-6 inline-flex items-center gap-2 rounded-lg bg-brand px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand-dark"
        >
          কর্মী পোর্টাল
        </Link>
      </div>
    );
  }

  return (
    <div className="news-container py-6 lg:py-8">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-2 text-xs text-muted">
        <p>
          আজকের প্রকাশিত সংবাদ:{" "}
          <span className="font-semibold text-ink">
            {formatBanglaNumber(totalPublished)}টি
          </span>
        </p>
        <Link
          href="/latest"
          className="font-semibold text-brand transition-colors hover:text-brand-dark"
        >
          সর্বশেষ সব খবর →
        </Link>
      </div>

      <section className="grid gap-8 lg:grid-cols-12">
        <div className="lg:col-span-8">
          <ArticleCard article={lead} variant="hero" eager />

          {secondary.length > 0 ? (
            <div className="mt-9 grid gap-x-6 gap-y-8 border-t border-line pt-8 sm:grid-cols-2">
              {secondary.slice(0, 2).map((article) => (
                <ArticleCard
                  key={article.id}
                  article={article}
                  variant="featured"
                />
              ))}
            </div>
          ) : null}
        </div>

        <aside className="space-y-6 lg:col-span-4">
          <section className="rounded-xl border border-line bg-white p-5 shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
            <header className="flex items-center gap-2 border-b-2 border-ink pb-2.5">
              <span className="h-5 w-1.5 shrink-0 rounded-sm bg-brand" />
              <h2 className="font-serif text-xl font-bold text-ink">
                সর্বশেষ
              </h2>
            </header>
            <ol className="mt-2 divide-y divide-line">
              {latest.slice(0, 6).map((article) => (
                <li key={article.id} className="py-3 first:pt-3 last:pb-1">
                  <ArticleCard
                    article={article}
                    variant="compact"
                    showCategory={false}
                  />
                </li>
              ))}
            </ol>
            <Link
              href="/latest"
              className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-brand transition-colors hover:text-brand-dark"
            >
              সব সর্বশেষ সংবাদ
              <span aria-hidden="true">→</span>
            </Link>
          </section>

          <MostReadList articles={mostRead} />
        </aside>
      </section>

      {secondary.length > 2 ? (
        <section className="mt-12 border-t border-line pt-8">
          <SectionHeader title="নির্বাচিত খবর" />
          <div className="mt-6 grid gap-x-6 gap-y-9 sm:grid-cols-2 lg:grid-cols-4">
            {secondary.slice(2, 6).map((article) => (
              <ArticleCard
                key={article.id}
                article={article}
                variant="featured"
              />
            ))}
          </div>
        </section>
      ) : null}

      {featureSections.map((section) => (
        <section
          key={section.category.id}
          className="mt-12 border-t border-line pt-8"
        >
          <SectionHeader
            title={section.category.name}
            href={`/category/${section.category.slug}`}
          />
          <div className="mt-6 grid gap-8 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <ArticleCard article={section.lead} variant="section" />
            </div>
            <div className="flex flex-col divide-y divide-line lg:col-span-5">
              {section.items.map((article) => (
                <ArticleCard
                  key={article.id}
                  article={article}
                  variant="horizontal"
                  className="py-4 first:pt-0 last:pb-0"
                />
              ))}
            </div>
          </div>
        </section>
      ))}

      <section className="mt-12 border-t border-line pt-8">
        <SectionHeader title="সব বিভাগ" subtitle="বিভাগ ও উপবিভাগ অনুযায়ী খবর খুঁজুন" />
        <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {categories.map((category) => (
            <Link
              key={category.id}
              href={`/category/${category.slug}`}
              className="rounded-xl border border-line bg-white p-4 transition-colors hover:border-brand"
            >
              <h3 className="font-serif text-lg font-bold text-ink">
                {category.name}
              </h3>
              {category.children.length > 0 ? (
                <p className="mt-1.5 text-xs leading-6 text-muted">
                  {category.children.map((child) => child.name).join(" • ")}
                </p>
              ) : (
                <p className="mt-1.5 text-xs leading-6 text-muted">
                  {category.description}
                </p>
              )}
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
