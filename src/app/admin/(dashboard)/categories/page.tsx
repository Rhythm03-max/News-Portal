import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AlertCircle, CheckCircle2 } from "lucide-react";
import CategoryManager from "./CategoryManager";
import { listAdminCategories } from "@/lib/admin";
import { requireUser } from "@/lib/auth";
import { firstParam } from "@/lib/params";

export const metadata: Metadata = {
  title: "বিভাগসমূহ",
};

export const dynamic = "force-dynamic";

interface CategoriesPageProps {
  searchParams: Promise<{ ok?: string | string[]; error?: string | string[] }>;
}

export default async function AdminCategoriesPage({
  searchParams,
}: CategoriesPageProps) {
  const user = await requireUser();
  if (user.role === "REPORTER") redirect("/admin");

  const [categories, params] = await Promise.all([
    listAdminCategories(),
    searchParams,
  ]);
  const ok = firstParam(params.ok);
  const error = firstParam(params.error);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-2xl font-extrabold text-ink sm:text-3xl">
          বিভাগসমূহ
        </h1>
        <p className="mt-1.5 text-sm text-muted">
          সংবাদের বিভাগ ও উপবিভাগ তৈরি, সাজান ও পরিচালনা করুন।
        </p>
      </div>

      {ok ? (
        <div
          role="status"
          className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm leading-6 text-emerald-800"
        >
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{ok}</span>
        </div>
      ) : null}

      {error ? (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm leading-6 text-red-800"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      ) : null}

      <CategoryManager categories={categories} />
    </div>
  );
}
