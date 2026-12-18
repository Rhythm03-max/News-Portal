import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import ArticleCard from "@/components/reader/ArticleCard";
import Pagination from "@/components/reader/Pagination";
import { getAuthorArticles, getAuthorById } from "@/lib/articles";
import { formatBanglaNumber } from "@/lib/format";
import { parsePage } from "@/lib/params";
import { ROLE_LABELS, type Role } from "@/lib/types";

interface AuthorPageProps {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ page?: string | string[] }>;
}

function parseAuthorId(value: string): number | null {
  if (!/^\d+$/.test(value)) return null;
  const id = Number(value);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
}

export async function generateMetadata({
  params,
}: AuthorPageProps): Promise<Metadata> {
  const { id: rawId } = await params;
  const id = parseAuthorId(rawId);
  if (!id) return { title: "লেখক পাওয়া যায়নি" };
  const author = await getAuthorById(id);
  if (!author) return { title: "লেখক পাওয়া যায়নি" };
  return {
    title: author.name,
    description:
      author.bio || `${author.name}-এর লেখা সংবাদ, প্রতিবেদন ও বিশ্লেষণ।`,
  };
}

export default async function AuthorPage({
  params,
  searchParams,
}: AuthorPageProps) {
  const { id: rawId } = await params;
  const id = parseAuthorId(rawId);
  if (!id) notFound();

  const author = await getAuthorById(id);
  if (!author) notFound();

  const search = await searchParams;
  const page = parsePage(search.page);
  const result = await getAuthorArticles(id, page, 10);
  const roleLabel =
    ROLE_LABELS[author.role as Role] ?? author.role ?? "সাংবাদিক";
  const initial = author.name.trim().charAt(0) || "খ";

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
        <span className="text-ink">লেখক</span>
      </nav>

      <header className="mt-5 flex flex-col items-start gap-5 rounded-2xl border border-line bg-white p-6 sm:flex-row sm:items-center sm:p-8">
        <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-full bg-brand/10 font-serif text-3xl font-extrabold text-brand">
          {initial}
        </div>
        <div>
          <p className="text-[11px] font-bold uppercase tracking-wide text-brand">
            {roleLabel}
          </p>
          <h1 className="mt-1 font-serif text-3xl font-extrabold text-ink sm:text-4xl">
            {author.name}
          </h1>
          {author.bio ? (
            <p className="mt-2 max-w-2xl text-sm leading-7 text-muted">
              {author.bio}
            </p>
          ) : null}
          <p className="mt-3 text-xs text-muted">
            মোট {formatBanglaNumber(result.total)}টি সংবাদ প্রকাশিত হয়েছে
          </p>
        </div>
      </header>

      {result.articles.length === 0 ? (
        <div className="mt-10 rounded-xl border border-dashed border-line bg-white p-10 text-center">
          <p className="font-serif text-xl font-bold text-ink">
            এই লেখকের কোনো প্রকাশিত সংবাদ নেই
          </p>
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
            basePath={`/author/${author.id}`}
          />
        </>
      )}
    </div>
  );
}
