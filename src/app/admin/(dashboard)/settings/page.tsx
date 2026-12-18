import type { Metadata } from "next";
import { AlertCircle, CheckCircle2, Save } from "lucide-react";
import { updateSettingsAction } from "./actions";
import { requireAdmin } from "@/lib/auth";
import { firstParam } from "@/lib/params";
import { getSettings } from "@/lib/settings";

export const metadata: Metadata = {
  title: "সাইট সেটিংস",
};

export const dynamic = "force-dynamic";

interface SettingsPageProps {
  searchParams: Promise<{
    ok?: string | string[];
    error?: string | string[];
    saved?: string | string[];
  }>;
}

const inputClass =
  "w-full rounded-lg border border-line bg-white px-3.5 py-2.5 text-sm text-ink outline-none transition-colors placeholder:text-muted/60 focus:border-brand focus:ring-2 focus:ring-brand/10";

const labelClass = "mb-1.5 block text-sm font-semibold text-ink";

export default async function AdminSettingsPage({
  searchParams,
}: SettingsPageProps) {
  await requireAdmin();
  const [settings, params] = await Promise.all([getSettings(), searchParams]);
  const ok = firstParam(params.ok);
  const saved = firstParam(params.saved) === "1";

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-2xl font-extrabold text-ink sm:text-3xl">
          সাইট সেটিংস
        </h1>
        <p className="mt-1.5 text-sm text-muted">
          ওয়েবসাইটের নাম, ট্যাগলাইন, ফুটার ও সামাজিক যোগাযোগের ঠিকানা পরিবর্তন
          করুন।
        </p>
      </div>

      {saved || ok ? (
        <div
          role="status"
          className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm leading-6 text-emerald-800"
        >
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{ok || "সেটিংস সংরক্ষণ করা হয়েছে।"}</span>
        </div>
      ) : null}

      {firstParam(params.error) ? (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm leading-6 text-red-800"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{firstParam(params.error)}</span>
        </div>
      ) : null}

      <form
        action={updateSettingsAction}
        className="space-y-6 rounded-xl border border-line bg-white p-5 sm:p-6"
      >
        <section className="space-y-4">
          <h2 className="font-serif text-lg font-bold text-ink">
            সাধারণ তথ্য
          </h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="siteName" className={labelClass}>
                সাইটের নাম
              </label>
              <input
                id="siteName"
                name="siteName"
                defaultValue={settings.siteName}
                required
                maxLength={80}
                className={inputClass}
              />
            </div>
            <div>
              <label htmlFor="contactEmail" className={labelClass}>
                যোগাযোগের ইমেইল
              </label>
              <input
                id="contactEmail"
                name="contactEmail"
                type="email"
                defaultValue={settings.contactEmail}
                maxLength={160}
                className={inputClass}
              />
            </div>
          </div>
          <div>
            <label htmlFor="tagline" className={labelClass}>
              ট্যাগলাইন
            </label>
            <input
              id="tagline"
              name="tagline"
              defaultValue={settings.tagline}
              maxLength={200}
              className={inputClass}
            />
          </div>
          <div>
            <label htmlFor="footerText" className={labelClass}>
              ফুটার লেখা
            </label>
            <textarea
              id="footerText"
              name="footerText"
              defaultValue={settings.footerText}
              maxLength={300}
              rows={3}
              className={`${inputClass} resize-y leading-7`}
            />
          </div>
        </section>

        <section className="space-y-4 border-t border-line pt-6">
          <div>
            <h2 className="font-serif text-lg font-bold text-ink">
              সামাজিক যোগাযোগ
            </h2>
            <p className="mt-1 text-xs leading-5 text-muted">
              খালি রাখলে ফুটারে সেই লিংকটি দেখানো হবে না।
            </p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="facebookUrl" className={labelClass}>
                ফেসবুক পেজের লিংক
              </label>
              <input
                id="facebookUrl"
                name="facebookUrl"
                type="url"
                defaultValue={settings.facebookUrl}
                maxLength={300}
                placeholder="https://facebook.com/..."
                className={inputClass}
              />
            </div>
            <div>
              <label htmlFor="youtubeUrl" className={labelClass}>
                ইউটিউব চ্যানেলের লিংক
              </label>
              <input
                id="youtubeUrl"
                name="youtubeUrl"
                type="url"
                defaultValue={settings.youtubeUrl}
                maxLength={300}
                placeholder="https://youtube.com/@..."
                className={inputClass}
              />
            </div>
          </div>
        </section>

        <div className="flex items-center gap-3 border-t border-line pt-5">
          <button
            type="submit"
            className="inline-flex items-center gap-2 rounded-lg bg-brand px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand-dark"
          >
            <Save className="h-4 w-4" />
            সেটিংস সংরক্ষণ করুন
          </button>
        </div>
      </form>
    </div>
  );
}
