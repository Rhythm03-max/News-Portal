import Link from "next/link";
import { getBreakingArticles } from "@/lib/articles";
import { getCategoryTree } from "@/lib/categories";
import { formatRelativeBn, getTodayDateStrip } from "@/lib/format";
import { getSettings } from "@/lib/settings";
import type { Article, CategoryNode, SiteSettings } from "@/lib/types";
import { Clock3, Search } from "lucide-react";

function BreakingTicker({ articles }: { articles: Article[] }) {
  if (articles.length === 0) return null;
  const group = (copy: number) => (
    <div className="flex shrink-0 items-center" aria-hidden={copy === 1}>
      {articles.map((article) => (
        <Link
          key={`${copy}-${article.id}`}
          href={`/article/${article.slug}`}
          tabIndex={copy === 1 ? -1 : undefined}
          className="mx-3 inline-flex items-center gap-2 text-[13px] font-medium text-ink transition-colors hover:text-brand sm:text-sm"
        >
          <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-brand" />
          <span>{article.title}</span>
          <span className="ml-2 text-xs text-muted">
            {formatRelativeBn(article.publishedAt)}
          </span>
        </Link>
      ))}
    </div>
  );

  return (
    <div className="border-b border-line bg-[#fff6f5]">
      <div className="news-container flex items-center gap-2 py-2.5">
        <span className="inline-flex shrink-0 items-center gap-1.5 rounded-sm bg-brand px-2.5 py-1 text-[11px] font-bold text-white">
          <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-white" />
          ব্রেকিং
        </span>
        <div className="ticker-wrap min-w-0 flex-1">
          <div className="ticker-track">
            {group(0)}
            {group(1)}
          </div>
        </div>
      </div>
    </div>
  );
}

interface SiteHeaderProps {
  settings: SiteSettings;
  categories: CategoryNode[];
  breaking: Article[];
}

export default function SiteHeader({
  settings,
  categories,
  breaking,
}: SiteHeaderProps) {
  const { bangla, hijri } = getTodayDateStrip();
  const menuCategories = categories.filter((category) => category.showInMenu);

  return (
    <header className="border-b border-line bg-paper">
      <div className="bg-ink text-white/80">
        <div className="news-container flex h-9 items-center justify-between gap-4 text-[11px] sm:text-xs">
          <p className="truncate">{bangla}</p>
          <div className="hidden items-center gap-4 sm:flex">
            {hijri ? <span className="hidden md:inline">হিজরি: {hijri}</span> : null}
            <a
              href={`mailto:${settings.contactEmail}`}
              className="transition-colors hover:text-white"
            >
              যোগাযোগ
            </a>
            <Link
              href="/admin"
              className="transition-colors hover:text-white"
            >
              কর্মী পোর্টাল
            </Link>
          </div>
        </div>
      </div>

      <div className="news-container py-5 lg:py-6">
        <div className="flex flex-col items-center gap-4 lg:grid lg:grid-cols-[1fr_auto_1fr] lg:items-center lg:gap-6">
          <div className="hidden text-xs leading-6 text-muted lg:block">
            <p className="font-medium text-ink">সংস্করণ: অনলাইন</p>
            <p>ঢাকা, বাংলাদেশ</p>
            {hijri ? <p className="hidden xl:block">হিজরি: {hijri}</p> : null}
          </div>

          <Link href="/" className="group text-center">
            <span className="block font-serif text-[2.6rem] font-extrabold leading-none text-brand transition-colors group-hover:text-brand-dark sm:text-5xl lg:text-[3.25rem]">
              {settings.siteName}
            </span>
            <span className="mt-2 block text-xs text-muted sm:text-[13px]">
              {settings.tagline}
            </span>
          </Link>

          <div className="w-full max-w-md lg:justify-self-end">
            <form
              action="/search"
              method="get"
              role="search"
              className="flex items-center overflow-hidden rounded-lg border border-line bg-white shadow-sm focus-within:border-brand/60 focus-within:ring-2 focus-within:ring-brand/10"
            >
              <input
                type="search"
                name="q"
                placeholder="সংবাদ, বিভাগ বা বিষয় খুঁজুন..."
                aria-label="সংবাদ খুঁজুন"
                className="min-w-0 flex-1 bg-transparent px-3.5 py-2.5 text-sm text-ink outline-none placeholder:text-muted/70"
              />
              <button
                type="submit"
                aria-label="অনুসন্ধান করুন"
                className="inline-flex h-11 w-11 shrink-0 items-center justify-center bg-brand text-white transition-colors hover:bg-brand-dark"
              >
                <Search className="h-4 w-4" />
              </button>
            </form>
          </div>
        </div>
      </div>

      <nav
        aria-label="প্রধান মেনু"
        className="sticky top-0 z-40 bg-brand text-white shadow-sm"
      >
        <div className="news-container">
          <div className="no-scrollbar flex items-center overflow-x-auto">
            <Link
              href="/"
              className="shrink-0 px-3 py-2.5 text-sm font-semibold transition-colors hover:bg-brand-dark"
            >
              প্রচ্ছদ
            </Link>
            {menuCategories.map((category) => (
              <Link
                key={category.id}
                href={`/category/${category.slug}`}
                className="shrink-0 whitespace-nowrap px-3 py-2.5 text-sm font-medium text-white/95 transition-colors hover:bg-brand-dark hover:text-white"
              >
                {category.name}
              </Link>
            ))}
            <Link
              href="/latest"
              className="ml-auto hidden shrink-0 items-center gap-1.5 px-3 py-2.5 text-sm font-medium text-white/95 transition-colors hover:bg-brand-dark hover:text-white sm:inline-flex"
            >
              <Clock3 className="h-3.5 w-3.5" />
              সর্বশেষ
            </Link>
          </div>
        </div>
      </nav>

      <BreakingTicker articles={breaking} />
    </header>
  );
}

export async function getHeaderData() {
  const [settings, categories, breaking] = await Promise.all([
    getSettings(),
    getCategoryTree(),
    getBreakingArticles(6),
  ]);
  return { settings, categories, breaking };
}
