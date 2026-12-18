import type { ReactNode } from "react";
import SiteFooter from "@/components/reader/SiteFooter";
import SiteHeader from "@/components/reader/SiteHeader";
import { getBreakingArticles } from "@/lib/articles";
import { getCategoryTree } from "@/lib/categories";
import { getSettings } from "@/lib/settings";

export const dynamic = "force-dynamic";

export default async function ReaderLayout({
  children,
}: {
  children: ReactNode;
}) {
  const [settings, categories, breaking] = await Promise.all([
    getSettings(),
    getCategoryTree(),
    getBreakingArticles(6),
  ]);

  return (
    <div className="flex min-h-screen flex-col bg-paper">
      <SiteHeader
        settings={settings}
        categories={categories}
        breaking={breaking}
      />
      <main className="flex-1">{children}</main>
      <SiteFooter settings={settings} categories={categories} />
    </div>
  );
}
