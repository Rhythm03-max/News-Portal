import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import LoginForm from "@/components/admin/LoginForm";
import { getCurrentUser } from "@/lib/auth";

export const metadata: Metadata = {
  title: "কর্মী লগইন",
  description: "খবরপত্র কর্মী পোর্টালে প্রবেশ করুন।",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default async function AdminLoginPage() {
  const user = await getCurrentUser();
  if (user) redirect("/admin");

  return (
    <main className="grid min-h-screen bg-paper lg:grid-cols-2">
      <section className="relative hidden overflow-hidden bg-ink p-12 text-white lg:flex lg:flex-col lg:justify-between">
        <div
          className="pointer-events-none absolute -right-24 -top-24 h-96 w-96 rounded-full bg-brand/30 blur-3xl"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute -bottom-32 -left-16 h-96 w-96 rounded-full bg-white/5 blur-3xl"
          aria-hidden="true"
        />
        <Link
          href="/"
          className="relative font-serif text-4xl font-extrabold leading-none text-white"
        >
          খবরপত্র
        </Link>
        <div className="relative max-w-lg">
          <p className="text-xs font-bold uppercase tracking-wider text-white/50">
            কর্মী পোর্টাল
          </p>
          <h2 className="mt-4 font-serif text-4xl font-bold leading-[1.5]">
            সত্যের সন্ধানে, প্রতি মুহূর্তে।
          </h2>
          <p className="mt-5 text-sm leading-8 text-white/65">
            সংবাদ লেখা, সম্পাদনা, পর্যালোচনা ও প্রকাশ—সব কাজ এক জায়গায়। বিভাগ
            ব্যবস্থাপনা, মিডিয়া লাইব্রেরি ও সাইট সেটিংসও নিয়ন্ত্রণ করুন সহজে।
          </p>
          <ul className="mt-8 space-y-3 text-sm text-white/75">
            <li className="flex items-center gap-2.5">
              <span className="h-1.5 w-1.5 rounded-full bg-brand" />
              রিচ টেক্সট এডিটর ও ছবি আপলোড
            </li>
            <li className="flex items-center gap-2.5">
              <span className="h-1.5 w-1.5 rounded-full bg-brand" />
              সম্পাদকীয় পর্যালোচনা ও সময়সূচিত প্রকাশ
            </li>
            <li className="flex items-center gap-2.5">
              <span className="h-1.5 w-1.5 rounded-full bg-brand" />
              ভূমিকা অনুযায়ী নিয়ন্ত্রিত প্রবেশাধিকার
            </li>
          </ul>
        </div>
        <p className="relative text-xs text-white/40">
          © {new Date().getFullYear()} খবরপত্র। সর্বস্বত্ব সংরক্ষিত।
        </p>
      </section>

      <section className="flex items-center justify-center px-5 py-12 sm:px-10">
        <LoginForm />
      </section>
    </main>
  );
}
