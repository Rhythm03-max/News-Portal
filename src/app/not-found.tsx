import Link from "next/link";

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-paper px-6 py-16 text-center">
      <Link
        href="/"
        className="font-serif text-4xl font-extrabold leading-none text-brand"
      >
        খবরপত্র
      </Link>
      <p className="mt-8 font-serif text-7xl font-extrabold text-ink/15">৪০৪</p>
      <h1 className="mt-4 font-serif text-2xl font-bold text-ink sm:text-3xl">
        দুঃখিত, পৃষ্ঠাটি খুঁজে পাওয়া যায়নি
      </h1>
      <p className="mt-3 max-w-md text-sm leading-8 text-muted">
        আপনি যে সংবাদ বা পৃষ্ঠাটি খুঁজছেন সেটি সরিয়ে ফেলা হয়েছে, অথবা ঠিকানাটি
        ভুল হয়েছে।
      </p>
      <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
        <Link
          href="/"
          className="rounded-lg bg-brand px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand-dark"
        >
          প্রচ্ছদে ফিরে যান
        </Link>
        <Link
          href="/latest"
          className="rounded-lg border border-line bg-white px-5 py-2.5 text-sm font-semibold text-ink transition-colors hover:border-brand hover:text-brand"
        >
          সর্বশেষ সংবাদ
        </Link>
      </div>
    </div>
  );
}
