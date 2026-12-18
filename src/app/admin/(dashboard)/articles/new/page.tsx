import type { Metadata } from "next";
import ArticleEditor from "@/components/admin/ArticleEditor";
import { requireUser } from "@/lib/auth";
import { getCategories } from "@/lib/categories";

export const metadata: Metadata = {
  title: "নতুন সংবাদ",
};

export const dynamic = "force-dynamic";

export default async function NewArticlePage() {
  const user = await requireUser();
  const categories = await getCategories();

  return (
    <ArticleEditor mode="create" user={user} categories={categories} />
  );
}
