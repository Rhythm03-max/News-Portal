import Link from "next/link";
import { formatBanglaNumber } from "@/lib/format";
import type { CategoryNode, SiteSettings } from "@/lib/types";

interface SiteFooterProps {
  settings: SiteSettings;
  categories: CategoryNode[];
}

export default function SiteFooter({ settings, categories }: SiteFooterProps) {
  const year = formatBanglaNumber(new Date().getFullYear());
  const primary = categories.slice(0, 8);
  const more = categories.slice(8);

  return (
    <footer className="mt-16 bg-ink text-white/75">
      <div className="border-t-4 border-brand">
        <div className="news-container grid gap-10 py-12 md:grid-cols-2 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <Link
              href="/"
              className="inline-block font-serif text-4xl font-extrabold leading-none text-white"
            >
              {settings.siteName}
            </Link>
            <p className="mt-2 text-sm text-white/60">{settings.tagline}</p>
            <p className="mt-5 max-w-sm text-sm leading-7 text-white/70">
              {settings.footerText}
            </p>
            <div className="mt-6 space-y-1.5 text-sm">
              <p>
                <span className="text-white/50">ইমেইল: </span>
                <a
                  href={`mailto:${settings.contactEmail}`}
                  className="transition-colors hover:text-white"
                >
                  {settings.contactEmail}
                </a>
              </p>
            </div>
          </div>

          <div className="lg:col-span-4">
            <h2 className="text-xs font-bold uppercase tracking-wider text-white/50">
              বিভাগসমূহ
            </h2>
            <div className="mt-4 grid grid-cols-2 gap-x-6 gap-y-3 text-sm">
              {categories.map((category) => (
                <Link
                  key={category.id}
                  href={`/category/${category.slug}`}
                  className="transition-colors hover:text-white"
                >
                  {category.name}
                </Link>
              ))}
            </div>
          </div>

          <div className="lg:col-span-4">
            <h2 className="text-xs font-bold uppercase tracking-wider text-white/50">
              পাঠক সেবা
            </h2>
            <div className="mt-4 grid gap-3 text-sm sm:grid-cols-2 lg:grid-cols-1">
              <Link href="/latest" className="transition-colors hover:text-white">
                সর্বশেষ সংবাদ
              </Link>
              <Link href="/search" className="transition-colors hover:text-white">
                সংবাদ অনুসন্ধান
              </Link>
              <Link href="/rss.xml" className="transition-colors hover:text-white">
                আরএসএস ফিড
              </Link>
              <Link href="/sitemap.xml" className="transition-colors hover:text-white">
                সাইটম্যাপ
              </Link>
              <Link href="/admin" className="transition-colors hover:text-white">
                কর্মী পোর্টাল
              </Link>
            </div>
            {primary.length > 0 ? (
              <div className="mt-6 flex flex-wrap gap-2">
                {primary.slice(0, 4).map((category) => (
                  <Link
                    key={category.id}
                    href={`/category/${category.slug}`}
                    className="rounded-full border border-white/15 px-3 py-1 text-xs text-white/70 transition-colors hover:border-white/40 hover:text-white"
                  >
                    {category.name}
                  </Link>
                ))}
                {more.length > 0 ? (
                  <span className="rounded-full border border-white/10 px-3 py-1 text-xs text-white/40">
                    আরও {formatBanglaNumber(more.length)}টি
                  </span>
                ) : null}
              </div>
            ) : null}
          </div>
        </div>
      </div>

      <div className="border-t border-white/10">
        <div className="news-container flex flex-col items-center justify-between gap-2 py-5 text-xs text-white/50 sm:flex-row">
          <p>
            © {year} {settings.siteName}। সর্বস্বত্ব সংরক্ষিত।
          </p>
          <p>স্বাধীন ও দায়বদ্ধ সাংবাদিকতার প্রতিশ্রুতি।</p>
        </div>
      </div>
    </footer>
  );
}
