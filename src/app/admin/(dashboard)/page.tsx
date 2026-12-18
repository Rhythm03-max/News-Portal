import type { Metadata } from "next";
import Link from "next/link";
import {
  CalendarClock,
  Eye,
  FileText,
  Inbox,
  Newspaper,
  PenLine,
  TrendingUp,
} from "lucide-react";
import { requireUser } from "@/lib/auth";
import { getDashboardStats } from "@/lib/admin";
import { formatBanglaNumber, formatRelativeBn } from "@/lib/format";
import { ROLE_LABELS, STATUS_LABELS, STATUS_STYLES } from "@/lib/types";

export const metadata: Metadata = {
  title: "ড্যাশবোর্ড",
};

export const dynamic = "force-dynamic";

export default async function AdminDashboardPage() {
  const user = await requireUser();
  const stats = await getDashboardStats(user);
  const scoped = user.role === "REPORTER";

  const cards = [
    {
      label: scoped ? "আমার সব সংবাদ" : "মোট সংবাদ",
      value: stats.total,
      href: "/admin/articles",
      icon: FileText,
      tone: "bg-stone-100 text-ink",
    },
    {
      label: "প্রকাশিত",
      value: stats.published,
      href: "/admin/articles?status=PUBLISHED",
      icon: Newspaper,
      tone: "bg-emerald-50 text-emerald-700",
    },
    {
      label: "পর্যালোচনায়",
      value: stats.pending,
      href: "/admin/articles?status=PENDING",
      icon: Inbox,
      tone: "bg-amber-50 text-amber-700",
    },
    {
      label: "ড্রাফট",
      value: stats.drafts,
      href: "/admin/articles?status=DRAFT",
      icon: PenLine,
      tone: "bg-stone-100 text-stone-600",
    },
    {
      label: "সময়সূচিত",
      value: stats.scheduled,
      href: "/admin/articles?status=SCHEDULED",
      icon: CalendarClock,
      tone: "bg-sky-50 text-sky-700",
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-wide text-brand">
            {ROLE_LABELS[user.role]}
          </p>
          <h1 className="mt-1 font-serif text-2xl font-extrabold text-ink sm:text-3xl">
            ড্যাশবোর্ড
          </h1>
          <p className="mt-1.5 text-sm text-muted">
            স্বাগতম, {user.name}। আজকের কাজের সারসংক্ষেপ দেখুন।
          </p>
        </div>
        <Link
          href="/admin/articles/new"
          className="inline-flex items-center gap-2 rounded-lg bg-brand px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand-dark"
        >
          <PenLine className="h-4 w-4" />
          নতুন সংবাদ লিখুন
        </Link>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <Link
              key={card.label}
              href={card.href}
              className="rounded-xl border border-line bg-white p-5 shadow-[0_1px_2px_rgba(0,0,0,0.03)] transition-colors hover:border-brand/40"
            >
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-semibold text-muted">{card.label}</p>
                <span
                  className={`inline-flex h-8 w-8 items-center justify-center rounded-lg ${card.tone}`}
                >
                  <Icon className="h-4 w-4" />
                </span>
              </div>
              <p className="mt-3 font-serif text-3xl font-extrabold text-ink">
                {formatBanglaNumber(card.value)}
              </p>
            </Link>
          );
        })}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-white px-5 py-4">
        <div className="flex items-center gap-3">
          <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-brand/10 text-brand">
            <Eye className="h-4 w-4" />
          </span>
          <div>
            <p className="text-xs text-muted">মোট পাঠকভিউ</p>
            <p className="font-serif text-xl font-extrabold text-ink">
              {formatBanglaNumber(stats.totalViews)}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 text-xs text-muted">
          <TrendingUp className="h-4 w-4 text-emerald-600" />
          <span>প্রকাশিত সব সংবাদের সর্বমোট ভিউ</span>
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-12">
        <section className="rounded-xl border border-line bg-white xl:col-span-8">
          <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-4">
            <h2 className="font-serif text-lg font-bold text-ink">
              সাম্প্রতিক সংবাদ
            </h2>
            <Link
              href="/admin/articles"
              className="text-xs font-semibold text-brand hover:text-brand-dark"
            >
              সব দেখুন →
            </Link>
          </div>

          {stats.recent.length === 0 ? (
            <div className="px-5 py-10 text-center">
              <p className="text-sm text-muted">এখনো কোনো সংবাদ যুক্ত হয়নি।</p>
              <Link
                href="/admin/articles/new"
                className="mt-4 inline-flex items-center gap-2 rounded-lg bg-brand px-4 py-2 text-sm font-semibold text-white hover:bg-brand-dark"
              >
                প্রথম সংবাদ লিখুন
              </Link>
            </div>
          ) : (
            <ul className="divide-y divide-line">
              {stats.recent.map((article) => (
                <li key={article.id}>
                  <Link
                    href={`/admin/articles/${article.id}`}
                    className="flex flex-wrap items-start justify-between gap-3 px-5 py-3.5 transition-colors hover:bg-[#faf8f4]"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="line-clamp-2 text-sm font-semibold leading-6 text-ink">
                        {article.title}
                      </p>
                      <p className="mt-1 text-xs text-muted">
                        {article.categoryName} • {article.authorName} •{" "}
                        {formatRelativeBn(article.updatedAt)}
                      </p>
                    </div>
                    <span
                      className={`inline-flex shrink-0 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${STATUS_STYLES[article.status]}`}
                    >
                      {STATUS_LABELS[article.status]}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="rounded-xl border border-line bg-white xl:col-span-4">
          <div className="border-b border-line px-5 py-4">
            <h2 className="font-serif text-lg font-bold text-ink">
              সর্বাধিক পঠিত
            </h2>
          </div>
          {stats.topViewed.length === 0 ? (
            <p className="px-5 py-8 text-center text-sm text-muted">
              প্রকাশিত সংবাদ নেই।
            </p>
          ) : (
            <ol className="divide-y divide-line">
              {stats.topViewed.map((article, index) => (
                <li key={article.id} className="flex gap-3 px-5 py-3.5">
                  <span className="w-6 shrink-0 font-serif text-xl font-extrabold leading-none text-brand/30">
                    {formatBanglaNumber(index + 1)}
                  </span>
                  <div className="min-w-0">
                    <Link
                      href={`/admin/articles/${article.id}`}
                      className="line-clamp-2 text-sm font-medium leading-6 text-ink hover:text-brand"
                    >
                      {article.title}
                    </Link>
                    <p className="mt-1 text-xs text-muted">
                      {formatBanglaNumber(article.views)} ভিউ
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          )}
        </section>
      </div>
    </div>
  );
}
