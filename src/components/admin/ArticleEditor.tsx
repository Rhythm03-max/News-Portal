"use client";

import {
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type ReactNode,
} from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  Archive,
  CalendarClock,
  Check,
  CheckCircle2,
  ExternalLink,
  ImagePlus,
  Loader2,
  Save,
  Send,
  Trash2,
  Upload,
} from "lucide-react";
import RichTextEditor from "./RichTextEditor";
import { formatDateTimeBn, formatDateTimeLocalDhaka } from "@/lib/format";
import {
  STATUS_LABELS,
  STATUS_STYLES,
  type Article,
  type ArticleAction,
  type ArticleStatus,
  type AuthUser,
  type Category,
} from "@/lib/types";

interface ArticleEditorProps {
  mode: "create" | "edit";
  user: AuthUser;
  categories: Category[];
  article?: Article;
}

const inputClass =
  "w-full rounded-lg border border-line bg-white px-3.5 py-2.5 text-sm text-ink outline-none transition-colors placeholder:text-muted/60 focus:border-brand focus:ring-2 focus:ring-brand/10";

const labelClass = "mb-1.5 block text-sm font-semibold text-ink";

const hintClass = "mt-1.5 text-xs leading-5 text-muted";

interface FlatCategory {
  category: Category;
  depth: number;
}

function flattenCategories(categories: Category[]): FlatCategory[] {
  const children = new Map<number | null, Category[]>();
  for (const category of categories) {
    const key = category.parentId ?? null;
    const list = children.get(key) ?? [];
    list.push(category);
    children.set(key, list);
  }
  const out: FlatCategory[] = [];
  const walk = (parentId: number | null, depth: number) => {
    for (const category of children.get(parentId) ?? []) {
      out.push({ category, depth });
      walk(category.id, depth + 1);
    }
  };
  walk(null, 0);
  return out;
}

function Field({
  label,
  htmlFor,
  hint,
  children,
}: {
  label: string;
  htmlFor?: string;
  hint?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div>
      <label htmlFor={htmlFor} className={labelClass}>
        {label}
      </label>
      {children}
      {hint ? <p className={hintClass}>{hint}</p> : null}
    </div>
  );
}

function Panel({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: ReactNode;
}) {
  return (
    <section className="rounded-xl border border-line bg-white p-5">
      <h2 className="font-serif text-lg font-bold text-ink">{title}</h2>
      {description ? (
        <p className="mt-1 text-xs leading-5 text-muted">{description}</p>
      ) : null}
      <div className="mt-4 space-y-4">{children}</div>
    </section>
  );
}

function Flag({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (value: boolean) => void;
}) {
  return (
    <label className="flex cursor-pointer items-center gap-2.5 text-sm text-ink">
      <input
        type="checkbox"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
        className="h-4 w-4 rounded border-line text-brand accent-[#b80000] focus:ring-brand/30"
      />
      {label}
    </label>
  );
}

export default function ArticleEditor({
  mode,
  user,
  categories,
  article,
}: ArticleEditorProps) {
  const router = useRouter();
  const editorial = user.role !== "REPORTER";

  const [title, setTitle] = useState(article?.title ?? "");
  const [subtitle, setSubtitle] = useState(article?.subtitle ?? "");
  const [slug, setSlug] = useState(article?.slug ?? "");
  const [summary, setSummary] = useState(article?.summary ?? "");
  const [categoryId, setCategoryId] = useState(
    article ? String(article.categoryId) : "",
  );
  const [byline, setByline] = useState(article?.byline ?? "");
  const [tags, setTags] = useState((article?.tags ?? []).join(", "));
  const [heroImageUrl, setHeroImageUrl] = useState(
    article?.heroImageUrl ?? "",
  );
  const [heroImageAlt, setHeroImageAlt] = useState(
    article?.heroImageAlt ?? "",
  );
  const [heroImageCaption, setHeroImageCaption] = useState(
    article?.heroImageCaption ?? "",
  );
  const [heroImageCredit, setHeroImageCredit] = useState(
    article?.heroImageCredit ?? "",
  );
  const [contentHtml, setContentHtml] = useState(article?.contentHtml ?? "");
  const [seoTitle, setSeoTitle] = useState(article?.seoTitle ?? "");
  const [seoDescription, setSeoDescription] = useState(
    article?.seoDescription ?? "",
  );
  const [isBreaking, setIsBreaking] = useState(article?.isBreaking ?? false);
  const [isFeatured, setIsFeatured] = useState(article?.isFeatured ?? false);
  const [isLead, setIsLead] = useState(article?.isLead ?? false);
  const [isExclusive, setIsExclusive] = useState(
    article?.isExclusive ?? false,
  );
  const [scheduledAt, setScheduledAt] = useState(
    article?.scheduledAt ? formatDateTimeLocalDhaka(article.scheduledAt) : "",
  );
  const [status, setStatus] = useState<ArticleStatus>(
    article?.status ?? "DRAFT",
  );
  const [saving, setSaving] = useState<ArticleAction | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [uploadingHero, setUploadingHero] = useState(false);

  const heroInputRef = useRef<HTMLInputElement>(null);

  const flatCategories = useMemo(
    () => flattenCategories(categories),
    [categories],
  );

  async function save(action: ArticleAction) {
    if (saving) return;
    setError(null);
    setNotice(null);

    if (title.trim().length < 2) {
      setError("সংবাদের শিরোনাম লিখুন (কমপক্ষে ২ অক্ষর)।");
      return;
    }
    if (!categoryId) {
      setError("একটি বিভাগ নির্বাচন করুন।");
      return;
    }
    if (action === "schedule" && !scheduledAt) {
      setError("প্রকাশের সময়সূচি নির্বাচন করুন।");
      return;
    }

    setSaving(action);
    try {
      const payload = {
        title,
        subtitle,
        slug,
        summary,
        contentHtml,
        categoryId: Number(categoryId),
        byline,
        tags,
        heroImageUrl,
        heroImageAlt,
        heroImageCaption,
        heroImageCredit,
        seoTitle,
        seoDescription,
        isBreaking,
        isFeatured,
        isLead,
        isExclusive,
        action,
        scheduledAt: action === "schedule" ? scheduledAt : undefined,
      };

      const url =
        mode === "create"
          ? "/api/admin/articles"
          : `/api/admin/articles/${article?.id}`;
      const response = await fetch(url, {
        method: mode === "create" ? "POST" : "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await response.json().catch(() => ({}))) as {
        error?: string;
        article?: Article;
      };

      if (response.status === 401) {
        router.replace("/admin/login");
        router.refresh();
        return;
      }
      if (!response.ok || !data.article) {
        setError(data.error || "সংবাদ সংরক্ষণ করা যায়নি। আবার চেষ্টা করুন।");
        return;
      }

      if (mode === "create") {
        router.replace(`/admin/articles/${data.article.id}`);
        router.refresh();
        return;
      }

      setStatus(data.article.status);
      setSlug(data.article.slug);
      setScheduledAt(
        data.article.scheduledAt
          ? formatDateTimeLocalDhaka(data.article.scheduledAt)
          : "",
      );
      setNotice("সংবাদটি সংরক্ষণ করা হয়েছে।");
      router.refresh();
    } catch {
      setError(
        "নেটওয়ার্ক সমস্যা হয়েছে। ইন্টারনেট সংযোগ পরীক্ষা করে আবার চেষ্টা করুন।",
      );
    } finally {
      setSaving(null);
    }
  }

  async function uploadHero(event: ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget;
    const file = input.files?.[0];
    input.value = "";
    if (!file) return;

    setError(null);
    setUploadingHero(true);
    try {
      const form = new FormData();
      form.append("file", file);
      if (heroImageAlt.trim()) form.append("alt", heroImageAlt.trim());
      if (heroImageCaption.trim()) {
        form.append("caption", heroImageCaption.trim());
      }
      if (heroImageCredit.trim()) form.append("credit", heroImageCredit.trim());

      const response = await fetch("/api/admin/upload", {
        method: "POST",
        body: form,
      });
      const data = (await response.json().catch(() => ({}))) as {
        error?: string;
        media?: { url?: string; alt?: string | null };
      };
      if (response.status === 401) {
        router.replace("/admin/login");
        router.refresh();
        return;
      }
      if (!response.ok || !data.media?.url) {
        setError(data.error || "ছবি আপলোড করা যায়নি।");
        return;
      }
      setHeroImageUrl(data.media.url);
      if (!heroImageAlt.trim() && data.media.alt) {
        setHeroImageAlt(data.media.alt);
      }
    } catch {
      setError("ছবি আপলোড করা যায়নি। আবার চেষ্টা করুন।");
    } finally {
      setUploadingHero(false);
    }
  }

  const disabled = saving !== null;
  const scheduleDisabled = disabled || uploadingHero;
  const hasArticleLink = Boolean(article && article.status === "PUBLISHED");

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="font-serif text-2xl font-extrabold text-ink sm:text-3xl">
              {mode === "create" ? "নতুন সংবাদ" : "সংবাদ সম্পাদনা"}
            </h1>
            <span
              className={`inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${STATUS_STYLES[status]}`}
            >
              {STATUS_LABELS[status]}
            </span>
          </div>
          <p className="mt-1.5 text-sm text-muted">
            {mode === "create"
              ? "শিরোনাম, সারাংশ ও বিষয়বস্তু লিখে খসড়া সংরক্ষণ করুন বা প্রকাশ করুন।"
              : `সর্বশেষ হালনাগাদ: ${formatDateTimeBn(article?.updatedAt)}`}
          </p>
        </div>
        <div className="flex items-center gap-2">
          {hasArticleLink ? (
            <Link
              href={`/article/${article?.slug}`}
              target="_blank"
              className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-white px-3 py-2 text-xs font-semibold text-ink transition-colors hover:border-brand hover:text-brand"
            >
              সাইটে দেখুন
              <ExternalLink className="h-3.5 w-3.5" />
            </Link>
          ) : null}
          <Link
            href="/admin/articles"
            className="rounded-lg border border-line bg-white px-3 py-2 text-xs font-semibold text-muted transition-colors hover:text-ink"
          >
            তালিকায় ফিরুন
          </Link>
        </div>
      </div>

      {error ? (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm leading-6 text-red-800"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      ) : null}

      {notice ? (
        <div
          role="status"
          className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm leading-6 text-emerald-800"
        >
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{notice}</span>
        </div>
      ) : null}

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
        <div className="space-y-6">
          <Panel title="মূল তথ্য">
            <Field label="শিরোনাম" htmlFor="title">
              <input
                id="title"
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                maxLength={200}
                placeholder="সংবাদের শিরোনাম লিখুন"
                className={`${inputClass} font-serif text-lg font-bold`}
              />
            </Field>

            <Field
              label="উপশিরোনাম"
              htmlFor="subtitle"
              hint="ঐচ্ছিক। শিরোনামের নিচে ছোট করে দেখানো হবে।"
            >
              <input
                id="subtitle"
                value={subtitle}
                onChange={(event) => setSubtitle(event.target.value)}
                maxLength={300}
                placeholder="সংক্ষিপ্ত উপশিরোনাম"
                className={inputClass}
              />
            </Field>

            <Field
              label="সংক্ষিপ্ত সারাংশ"
              htmlFor="summary"
              hint="প্রকাশের আগে আবশ্যক। প্রচ্ছদ ও তালিকায় ব্যবহৃত হবে।"
            >
              <textarea
                id="summary"
                value={summary}
                onChange={(event) => setSummary(event.target.value)}
                maxLength={600}
                rows={3}
                placeholder="সংবাদের মূল কথা দুই-তিন বাক্যে লিখুন"
                className={`${inputClass} resize-y leading-7`}
              />
            </Field>
          </Panel>

          <section className="rounded-xl border border-line bg-white p-5">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-serif text-lg font-bold text-ink">
                সংবাদের বিষয়বস্তু
              </h2>
              <span className="text-[11px] text-muted">
                ছবি যোগ করতে টুলবারের ছবি আইকন ব্যবহার করুন
              </span>
            </div>
            <RichTextEditor
              value={contentHtml}
              onChange={setContentHtml}
              disabled={disabled}
            />
          </section>

          <Panel
            title="মূল ছবি"
            description="প্রকাশের আগে আবশ্যক। অনুভূমিক ছবি সবচেয়ে ভালো দেখায়।"
          >
            <div className="flex flex-col gap-3 sm:flex-row">
              <input
                value={heroImageUrl}
                onChange={(event) => setHeroImageUrl(event.target.value)}
                placeholder="/uploads/... অথবা https://..."
                className={`${inputClass} flex-1`}
              />
              <button
                type="button"
                onClick={() => heroInputRef.current?.click()}
                disabled={scheduleDisabled}
                className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg border border-line bg-white px-3.5 py-2.5 text-sm font-semibold text-ink transition-colors hover:border-brand hover:text-brand disabled:opacity-60"
              >
                {uploadingHero ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Upload className="h-4 w-4" />
                )}
                আপলোড
              </button>
              <input
                ref={heroInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp,image/avif,image/gif"
                className="hidden"
                onChange={uploadHero}
              />
            </div>

            {heroImageUrl ? (
              <div className="overflow-hidden rounded-lg border border-line bg-[#faf8f4]">
                <img
                  src={heroImageUrl}
                  alt={heroImageAlt || "মূল ছবির প্রিভিউ"}
                  className="max-h-72 w-full object-cover"
                />
                <div className="flex items-center justify-between gap-3 border-t border-line px-3 py-2">
                  <span className="truncate text-xs text-muted">
                    {heroImageUrl}
                  </span>
                  <button
                    type="button"
                    onClick={() => setHeroImageUrl("")}
                    className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-red-700 hover:text-red-800"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    সরান
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex h-32 flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-line bg-[#faf8f4] text-muted">
                <ImagePlus className="h-6 w-6" />
                <p className="text-xs">এখনো কোনো ছবি যোগ করা হয়নি</p>
              </div>
            )}

            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="ছবির বিকল্প পাঠ (Alt)" htmlFor="hero-alt">
                <input
                  id="hero-alt"
                  value={heroImageAlt}
                  onChange={(event) => setHeroImageAlt(event.target.value)}
                  maxLength={250}
                  placeholder="ছবির বিষয়বস্তু সংক্ষেপে"
                  className={inputClass}
                />
              </Field>
              <Field label="ছবির কৃতিত্ব" htmlFor="hero-credit">
                <input
                  id="hero-credit"
                  value={heroImageCredit}
                  onChange={(event) => setHeroImageCredit(event.target.value)}
                  maxLength={150}
                  placeholder="ছবি: সংগৃহীত"
                  className={inputClass}
                />
              </Field>
            </div>
            <Field label="ছবির ক্যাপশন" htmlFor="hero-caption">
              <input
                id="hero-caption"
                value={heroImageCaption}
                onChange={(event) => setHeroImageCaption(event.target.value)}
                maxLength={300}
                placeholder="ছবির নিচে দেখানো হবে"
                className={inputClass}
              />
            </Field>
          </Panel>
        </div>

        <div className="space-y-6">
          <Panel title="প্রকাশনা">
            <div className="rounded-lg border border-line bg-[#faf8f4] px-3.5 py-3">
              <p className="text-xs text-muted">বর্তমান অবস্থা</p>
              <p className="mt-1 text-sm font-semibold text-ink">
                {STATUS_LABELS[status]}
              </p>
              {status === "SCHEDULED" && article?.scheduledAt ? (
                <p className="mt-1 text-xs text-muted">
                  প্রকাশ হবে: {formatDateTimeBn(article.scheduledAt)}
                </p>
              ) : null}
              {status === "PUBLISHED" && article?.publishedAt ? (
                <p className="mt-1 text-xs text-muted">
                  প্রকাশিত: {formatDateTimeBn(article.publishedAt)}
                </p>
              ) : null}
            </div>

            <button
              type="button"
              onClick={() => save("draft")}
              disabled={disabled}
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-ink px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-black disabled:cursor-not-allowed disabled:opacity-60"
            >
              {saving === "draft" ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Save className="h-4 w-4" />
              )}
              খসড়া সংরক্ষণ
            </button>

            <button
              type="button"
              onClick={() => save("submit")}
              disabled={disabled}
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-line bg-white px-4 py-2.5 text-sm font-semibold text-ink transition-colors hover:border-brand hover:text-brand disabled:cursor-not-allowed disabled:opacity-60"
            >
              {saving === "submit" ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Send className="h-4 w-4" />
              )}
              পর্যালোচনায় পাঠান
            </button>

            {editorial ? (
              <>
                <button
                  type="button"
                  onClick={() => save("publish")}
                  disabled={disabled}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-brand px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand-dark disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {saving === "publish" ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Check className="h-4 w-4" />
                  )}
                  প্রকাশ করুন
                </button>

                <div className="space-y-2 rounded-lg border border-line bg-[#faf8f4] p-3">
                  <label
                    htmlFor="scheduled-at"
                    className="flex items-center gap-1.5 text-xs font-semibold text-ink"
                  >
                    <CalendarClock className="h-3.5 w-3.5 text-brand" />
                    প্রকাশের সময়সূচি (ঢাকা সময়)
                  </label>
                  <input
                    id="scheduled-at"
                    type="datetime-local"
                    value={scheduledAt}
                    onChange={(event) => setScheduledAt(event.target.value)}
                    className={inputClass}
                  />
                  <button
                    type="button"
                    onClick={() => save("schedule")}
                    disabled={disabled}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-brand/30 bg-white px-3 py-2 text-xs font-semibold text-brand transition-colors hover:bg-brand hover:text-white disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {saving === "schedule" ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <CalendarClock className="h-3.5 w-3.5" />
                    )}
                    সময়সূচি দিন
                  </button>
                </div>

                {mode === "edit" && status !== "ARCHIVED" ? (
                  <button
                    type="button"
                    onClick={() => save("archive")}
                    disabled={disabled}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-line bg-white px-4 py-2.5 text-sm font-semibold text-muted transition-colors hover:border-red-200 hover:text-red-700 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {saving === "archive" ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Archive className="h-4 w-4" />
                    )}
                    আর্কাইভ করুন
                  </button>
                ) : null}
              </>
            ) : (
              <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2.5 text-xs leading-5 text-amber-800">
                প্রতিবেদক হিসেবে আপনি খসড়া সংরক্ষণ ও পর্যালোচনার জন্য পাঠাতে
                পারবেন। প্রকাশ, সময়সূচি ও আর্কাইভ সম্পাদক করবেন।
              </p>
            )}
          </Panel>

          <Panel title="বিভাগ ও পরিচিতি">
            <Field label="বিভাগ" htmlFor="category">
              <select
                id="category"
                value={categoryId}
                onChange={(event) => setCategoryId(event.target.value)}
                className={inputClass}
              >
                <option value="">বিভাগ নির্বাচন করুন</option>
                {flatCategories.map(({ category, depth }) => (
                  <option key={category.id} value={category.id}>
                    {depth > 0 ? `${"— ".repeat(depth)}` : ""}
                    {category.name}
                  </option>
                ))}
              </select>
            </Field>

            <Field
              label="বাইলাইন"
              htmlFor="byline"
              hint="খালি রাখলে আপনার নাম ব্যবহার হবে।"
            >
              <input
                id="byline"
                value={byline}
                onChange={(event) => setByline(event.target.value)}
                maxLength={120}
                placeholder="যেমন: নিজস্ব প্রতিবেদক"
                className={inputClass}
              />
            </Field>

            <Field
              label="ট্যাগ"
              htmlFor="tags"
              hint="কমা দিয়ে আলাদা করুন। সর্বোচ্চ ১২টি।"
            >
              <input
                id="tags"
                value={tags}
                onChange={(event) => setTags(event.target.value)}
                placeholder="রাজনীতি, নির্বাচন, ঢাকা"
                className={inputClass}
              />
            </Field>

            <Field
              label="স্লাগ"
              htmlFor="slug"
              hint="খালি রাখলে শিরোনাম থেকে স্বয়ংক্রিয়ভাবে তৈরি হবে।"
            >
              <input
                id="slug"
                value={slug}
                onChange={(event) => setSlug(event.target.value)}
                maxLength={110}
                placeholder="example-news-slug"
                className={`${inputClass} font-mono text-xs`}
              />
            </Field>
          </Panel>

          {editorial ? (
            <Panel
              title="সংবাদের গুরুত্ব"
              description="প্রচ্ছদ ও বিশেষ আয়োজনে সংবাদটি কোথায় দেখাবে তা নিয়ন্ত্রণ করুন।"
            >
              <div className="grid gap-2.5">
                <Flag
                  label="ব্রেকিং নিউজ"
                  checked={isBreaking}
                  onChange={setIsBreaking}
                />
                <Flag
                  label="ফিচার্ড সংবাদ"
                  checked={isFeatured}
                  onChange={setIsFeatured}
                />
                <Flag
                  label="প্রচ্ছদের প্রধান সংবাদ"
                  checked={isLead}
                  onChange={setIsLead}
                />
                <Flag
                  label="এক্সক্লুসিভ"
                  checked={isExclusive}
                  onChange={setIsExclusive}
                />
              </div>
            </Panel>
          ) : null}

          <Panel
            title="সার্চ ইঞ্জিন অপ্টিমাইজেশন"
            description="খালি রাখলে শিরোনাম ও সারাংশ ব্যবহার হবে।"
          >
            <Field label="SEO শিরোনাম" htmlFor="seo-title">
              <input
                id="seo-title"
                value={seoTitle}
                onChange={(event) => setSeoTitle(event.target.value)}
                maxLength={200}
                placeholder="সার্চে দেখানোর শিরোনাম"
                className={inputClass}
              />
            </Field>
            <Field label="SEO বর্ণনা" htmlFor="seo-description">
              <textarea
                id="seo-description"
                value={seoDescription}
                onChange={(event) => setSeoDescription(event.target.value)}
                maxLength={320}
                rows={3}
                placeholder="সার্চে দেখানোর সংক্ষিপ্ত বর্ণনা"
                className={`${inputClass} resize-y leading-6`}
              />
            </Field>
          </Panel>
        </div>
      </div>
    </div>
  );
}
