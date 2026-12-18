import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import ArticleEditor from "@/components/admin/ArticleEditor";
import { getAdminArticleById } from "@/lib/admin";
import { requireUser } from "@/lib/auth";
import { getCategories } from "@/lib/categories";

export const metadata: Metadata = {
  title: "সংবাদ সম্পাদনা",
};

export const dynamic = "force-dynamic";

interface EditArticlePageProps {
  params: Promise<{ id: string }>;
}

export default async function EditArticlePage({
  params,
}: EditArticlePageProps) {
  const user = await requireUser();
  const { id } = await params;
  if (!/^\d+$/.test(id)) notFound();

  const article = await getAdminArticleById(Number(id));
  if (!article) notFound();

  if (user.role === "REPORTER") {
    const editableStatus =
      article.status === "DRAFT" || article.status === "PENDING";
    if (article.authorId !== user.id || !editableStatus) {
      redirect("/admin/articles");
    }
  }

  const categories = await getCategories();

  return (
    <ArticleEditor
      mode="edit"
      user={user}
      categories={categories}
      article={article}
    />
  );
}
