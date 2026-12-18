import type { Metadata } from "next";
import Link from "next/link";
import { Pencil, Plus, Search } from "lucide-react";
import { listAdminArticles } from "@/lib/admin";
import { requireUser } from "@/lib/auth";
import { formatBanglaNumber, formatDateTimeBn } from "@/lib/format";
import { firstParam } from "@/lib/params";
import {
  STATUS_LABELS,
  STATUS_STYLES,
  type ArticleStatus,
} from "@/lib/types";

export const metadata: Metadata = {
  title: "সংবাদসমূহ",
};

export const dynamic = "force-dynamic";

const TABS: Array<{ value: string; label: string }> = [
  { value: "ALL", label: "সব" },
  { value: "DRAFT", label: "ড্রাফট" },
  { value: "PENDING", label: "পর্যালোচনায়" },
  { value: "PUBLISHED", label: "প্রকাশিত" },
  { value: "SCHEDULED", label: "সময়সূচিত" },
  { value: "ARCHIVED", label: "আর্কাইভড" },
];

const VALID_STATUSES = new Set(TABS.map((tab) => tab.value));

interface AdminArticlesPageProps {
  searchParams: Promise<{ status?: string | string[]; q?: string | string[] }>;
}

export default async function AdminArticlesPage({
  searchParams,
}: AdminArticlesPageProps) {
  const user = await requireUser();
  const params = await searchParams;
  const statusRaw = firstParam(params.status).toUpperCase();
  const status = VALID_STATUSES.has(statusRaw) ? statusRaw : "ALL";
  const q = firstParam(params.q).trim();

  const articles = await listAdminArticles({
    status,
    q: q || undefined,
    authorId: user.role === "REPORTER" ? user.id : undefined,
    limit: 100,
  });

  const tabHref = (value: string) => {
    const search = new URLSearchParams();
    if (value !== "ALL") search.set("status", value);
    if (q) search.set("q", q);
    const query = search.toString();
    return query ? `/admin/articles?${query}` : "/admin/articles";
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-2xl font-extrabold text-ink sm:text-3xl">
            সংবাদসমূহ
          </h1>
          <p className="mt-1.5 text-sm text-muted">
            {user.role === "REPORTER"
              ? "আপনার লেখা সংবাদগুলো দেখুন ও সম্পাদনা করুন।"
              : "সব সংবাদ দেখুন, সম্পাদনা করুন ও প্রকাশের অবস্থা নিয়ন্ত্রণ করুন।"}
          </p>
        </div>
        <Link
          href="/admin/articles/new"
          className="inline-flex items-center gap-2 rounded-lg bg-brand px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand-dark"
        >
          <Plus className="h-4 w-4" />
          নতুন সংবাদ
        </Link>
      </div>

      <div className="rounded-xl border border-line bg-white p-4 sm:p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto">
            {TABS.map((tab) => {
              const active = status === tab.value;
              return (
                <Link
                  key={tab.value}
                  href={tabHref(tab.value)}
                  className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                    active
                      ? "bg-ink text-white"
                      : "bg-[#f5f3ef] text-muted hover:text-ink"
                  }`}
                >
                  {tab.label}
                </Link>
              );
            })}
          </div>

          <form
            action="/admin/articles"
            method="get"
            className="flex items-center gap-2"
          >
            {status !== "ALL" ? (
              <input type="hidden" name="status" value={status} />
            ) : null}
            <div className="flex items-center overflow-hidden rounded-lg border border-line bg-white focus-within:border-brand focus-within:ring-2 focus-within:ring-brand/10">
              <input
                type="search"
                name="q"
                defaultValue={q}
                placeholder="শিরোনাম খুঁজুন..."
                aria-label="সংবাদের শিরোনাম খুঁজুন"
                className="w-48 bg-transparent px-3 py-2 text-sm text-ink outline-none placeholder:text-muted/60 sm:w-60"
              />
              <button
                type="submit"
                aria-label="খুঁজুন"
                className="inline-flex h-9 w-9 items-center justify-center text-muted transition-colors hover:text-brand"
              >
                <Search className="h-4 w-4" />
              </button>
            </div>
            {q || status !== "ALL" ? (
              <Link
                href="/admin/articles"
                className="text-xs font-semibold text-muted hover:text-brand"
              >
                রিসেট
              </Link>
            ) : null}
          </form>
        </div>
      </div>

      <div className="rounded-xl border border-line bg-white">
        {articles.length === 0 ? (
          <div className="px-5 py-12 text-center">
            <p className="font-serif text-lg font-bold text-ink">
              কোনো সংবাদ পাওয়া যায়নি
            </p>
            <p className="mt-2 text-sm text-muted">
              {q || status !== "ALL"
                ? "ফিল্টার পরিবর্তন করে আবার চেষ্টা করুন।"
                : "নতুন সংবাদ লিখে শুরু করুন।"}
            </p>
            <Link
              href="/admin/articles/new"
              className="mt-5 inline-flex items-center gap-2 rounded-lg bg-brand px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-dark"
            >
              <Plus className="h-4 w-4" />
              নতুন সংবাদ লিখুন
            </Link>
          </div>
        ) : (
          <div className="admin-table-wrap">
            <table className="w-full min-w-[860px] text-left text-sm">
              <thead>
                <tr className="border-b border-line bg-[#faf8f4] text-xs text-muted">
                  <th className="px-5 py-3 font-semibold">শিরোনাম</th>
                  <th className="px-4 py-3 font-semibold">বিভাগ</th>
                  <th className="px-4 py-3 font-semibold">লেখক</th>
                  <th className="px-4 py-3 font-semibold">অবস্থা</th>
                  <th className="px-4 py-3 text-right font-semibold">ভিউ</th>
                  <th className="px-4 py-3 font-semibold">হালনাগাদ</th>
                  <th className="px-5 py-3 text-right font-semibold">কাজ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {articles.map((article) => (
                  <tr key={article.id} className="align-top hover:bg-[#faf8f4]">
                    <td className="max-w-md px-5 py-4">
                      <Link
                        href={`/admin/articles/${article.id}`}
                        className="line-clamp-2 font-medium leading-6 text-ink hover:text-brand"
                      >
                        {article.title}
                      </Link>
                      <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px] text-muted">
                        <span>{article.slug}</span>
                        {article.isExclusive ? (
                          <span className="rounded-sm bg-brand px-1.5 py-0.5 text-[10px] font-bold text-white">
                            এক্সক্লুসিভ
                          </span>
                        ) : null}
                        {article.isBreaking ? (
                          <span className="rounded-sm bg-brand/10 px-1.5 py-0.5 text-[10px] font-bold text-brand">
                            ব্রেকিং
                          </span>
                        ) : null}
                        {article.isLead ? (
                          <span className="rounded-sm bg-ink px-1.5 py-0.5 text-[10px] font-bold text-white">
                            লিড
                          </span>
                        ) : null}
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-4 py-4 text-xs text-muted">
                      {article.parentCategoryName ? (
                        <span className="block text-[10px] text-muted/70">
                          {article.parentCategoryName}
                        </span>
                      ) : null}
                      {article.categoryName}
                    </td>
                    <td className="whitespace-nowrap px-4 py-4 text-xs text-muted">
                      {article.authorName}
                    </td>
                    <td className="whitespace-nowrap px-4 py-4">
                      <span
                        className={`inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${STATUS_STYLES[article.status as ArticleStatus]}`}
                      >
                        {STATUS_LABELS[article.status as ArticleStatus]}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-4 py-4 text-right text-xs text-muted">
                      {formatBanglaNumber(article.views)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-4 text-xs text-muted">
                      {formatDateTimeBn(article.updatedAt)}
                    </td>
                    <td className="whitespace-nowrap px-5 py-4 text-right">
                      <Link
                        href={`/admin/articles/${article.id}`}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-line text-muted transition-colors hover:border-brand hover:text-brand"
                        aria-label={`${article.title} সম্পাদনা করুন`}
                        title="সম্পাদনা করুন"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
