"use client";

import { useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Copy,
  ImagePlus,
  Loader2,
  Upload,
} from "lucide-react";
import { formatDateTimeBn } from "@/lib/format";
import type { MediaItem } from "@/lib/types";

function formatSize(bytes: number | null): string {
  if (bytes === null || !Number.isFinite(bytes)) return "";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default function MediaManager({ media }: { media: MediaItem[] }) {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [alt, setAlt] = useState("");
  const [caption, setCaption] = useState("");
  const [credit, setCredit] = useState("");
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<number | null>(null);

  function chooseFile(event: ChangeEvent<HTMLInputElement>) {
    const selected = event.target.files?.[0] ?? null;
    setError(null);
    setNotice(null);
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setFile(selected);
    setPreviewUrl(selected ? URL.createObjectURL(selected) : null);
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (uploading) return;
    setError(null);
    setNotice(null);

    if (!file) {
      setError("একটি ছবি নির্বাচন করুন।");
      return;
    }
    if (file.size > 6 * 1024 * 1024) {
      setError("ছবির আকার সর্বোচ্চ ৬ মেগাবাইট হতে পারে।");
      return;
    }

    setUploading(true);
    try {
      const form = new FormData();
      form.append("file", file);
      if (alt.trim()) form.append("alt", alt.trim());
      if (caption.trim()) form.append("caption", caption.trim());
      if (credit.trim()) form.append("credit", credit.trim());

      const response = await fetch("/api/admin/upload", {
        method: "POST",
        body: form,
      });
      const data = (await response.json().catch(() => ({}))) as {
        error?: string;
      };
      if (response.status === 401) {
        router.replace("/admin/login");
        router.refresh();
        return;
      }
      if (!response.ok) {
        setError(data.error || "ছবি আপলোড করা যায়নি। আবার চেষ্টা করুন।");
        return;
      }

      if (previewUrl) URL.revokeObjectURL(previewUrl);
      setFile(null);
      setPreviewUrl(null);
      setAlt("");
      setCaption("");
      setCredit("");
      if (fileInputRef.current) fileInputRef.current.value = "";
      setNotice("ছবিটি মিডিয়া লাইব্রেরিতে যোগ করা হয়েছে।");
      router.refresh();
    } catch {
      setError("নেটওয়ার্ক সমস্যা হয়েছে। আবার চেষ্টা করুন।");
    } finally {
      setUploading(false);
    }
  }

  async function copyUrl(item: MediaItem) {
    try {
      await navigator.clipboard.writeText(item.url);
      setCopiedId(item.id);
      window.setTimeout(() => {
        setCopiedId((current) => (current === item.id ? null : current));
      }, 1800);
    } catch {
      setError("ঠিকানা কপি করা যায়নি। ম্যানুয়ালি কপি করুন।");
    }
  }

  const inputClass =
    "w-full rounded-lg border border-line bg-white px-3.5 py-2.5 text-sm text-ink outline-none transition-colors placeholder:text-muted/60 focus:border-brand focus:ring-2 focus:ring-brand/10";

  return (
    <div className="space-y-6">
      <section className="rounded-xl border border-line bg-white p-5">
        <h2 className="font-serif text-lg font-bold text-ink">
          নতুন ছবি আপলোড করুন
        </h2>
        <p className="mt-1 text-xs leading-5 text-muted">
          JPG, PNG, WebP, AVIF বা GIF (সর্বোচ্চ ৬MB)। ছবি স্বয়ংক্রিয়ভাবে
          WebP-তে রূপান্তরিত ও সর্বোচ্চ ১৬০০ পিক্সেলে ছোট করা হবে।
        </p>

        {error ? (
          <div
            role="alert"
            className="mt-4 flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3.5 py-3 text-sm leading-6 text-red-800"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        ) : null}

        {notice ? (
          <div
            role="status"
            className="mt-4 flex items-start gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-3 text-sm leading-6 text-emerald-800"
          >
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{notice}</span>
          </div>
        ) : null}

        <form onSubmit={onSubmit} className="mt-5 grid gap-5 lg:grid-cols-2">
          <div className="space-y-4">
            <div>
              <label
                htmlFor="media-file"
                className="mb-1.5 block text-sm font-semibold text-ink"
              >
                ছবি নির্বাচন করুন
              </label>
              <input
                ref={fileInputRef}
                id="media-file"
                type="file"
                accept="image/jpeg,image/png,image/webp,image/avif,image/gif"
                onChange={chooseFile}
                className="block w-full cursor-pointer rounded-lg border border-line bg-white text-sm text-muted file:mr-3 file:cursor-pointer file:border-0 file:bg-[#f5f3ef] file:px-4 file:py-2.5 file:text-sm file:font-semibold file:text-ink hover:file:bg-[#ece7e0]"
              />
              {file ? (
                <p className="mt-1.5 text-xs text-muted">
                  {file.name} · {formatSize(file.size)}
                </p>
              ) : null}
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="media-alt"
                  className="mb-1.5 block text-sm font-semibold text-ink"
                >
                  বিকল্প পাঠ (Alt)
                </label>
                <input
                  id="media-alt"
                  value={alt}
                  onChange={(event) => setAlt(event.target.value)}
                  maxLength={250}
                  placeholder="ছবির বিষয়বস্তু"
                  className={inputClass}
                />
              </div>
              <div>
                <label
                  htmlFor="media-credit"
                  className="mb-1.5 block text-sm font-semibold text-ink"
                >
                  কৃতিত্ব
                </label>
                <input
                  id="media-credit"
                  value={credit}
                  onChange={(event) => setCredit(event.target.value)}
                  maxLength={150}
                  placeholder="ছবি: সংগৃহীত"
                  className={inputClass}
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="media-caption"
                className="mb-1.5 block text-sm font-semibold text-ink"
              >
                ক্যাপশন
              </label>
              <input
                id="media-caption"
                value={caption}
                onChange={(event) => setCaption(event.target.value)}
                maxLength={300}
                placeholder="ছবির বর্ণনা (ঐচ্ছিক)"
                className={inputClass}
              />
            </div>

            <button
              type="submit"
              disabled={uploading || !file}
              className="inline-flex items-center gap-2 rounded-lg bg-brand px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand-dark disabled:cursor-not-allowed disabled:opacity-60"
            >
              {uploading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Upload className="h-4 w-4" />
              )}
              {uploading ? "আপলোড হচ্ছে..." : "আপলোড করুন"}
            </button>
          </div>

          <div className="flex min-h-48 items-center justify-center overflow-hidden rounded-xl border border-dashed border-line bg-[#faf8f4]">
            {previewUrl ? (
              <img
                src={previewUrl}
                alt="নির্বাচিত ছবির প্রিভিউ"
                className="max-h-72 w-full object-contain"
              />
            ) : (
              <div className="flex flex-col items-center gap-2 px-6 py-10 text-center text-muted">
                <ImagePlus className="h-8 w-8" />
                <p className="text-xs">নির্বাচিত ছবির প্রিভিউ এখানে দেখা যাবে</p>
              </div>
            )}
          </div>
        </form>
      </section>

      <section>
        <div className="mb-4 flex items-end justify-between gap-3">
          <div>
            <h2 className="font-serif text-xl font-extrabold text-ink">
              মিডিয়া লাইব্রেরি
            </h2>
            <p className="mt-1 text-sm text-muted">
              সংবাদে ব্যবহৃত ও আপলোড করা ছবিসমূহ
            </p>
          </div>
          <span className="rounded-full bg-white px-3 py-1 text-xs font-semibold text-muted ring-1 ring-line">
            {media.length}টি ছবি
          </span>
        </div>

        {media.length === 0 ? (
          <div className="rounded-xl border border-line bg-white px-5 py-12 text-center">
            <ImagePlus className="mx-auto h-8 w-8 text-muted/60" />
            <p className="mt-3 font-serif text-lg font-bold text-ink">
              লাইব্রেরি এখনো খালি
            </p>
            <p className="mt-1 text-sm text-muted">
              উপরের ফর্ম থেকে প্রথম ছবি আপলোড করুন।
            </p>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {media.map((item) => (
              <article
                key={item.id}
                className="overflow-hidden rounded-xl border border-line bg-white"
              >
                <div className="aspect-[16/10] overflow-hidden bg-[#f0ece6]">
                  <img
                    src={item.url}
                    alt={item.alt || item.originalName || "মিডিয়া ছবি"}
                    loading="lazy"
                    className="h-full w-full object-cover"
                  />
                </div>
                <div className="space-y-2.5 p-3.5">
                  <div>
                    <p
                      className="line-clamp-2 text-xs font-medium leading-5 text-ink"
                      title={item.alt || item.originalName || item.url}
                    >
                      {item.alt || item.originalName || "নাম নেই"}
                    </p>
                    <p className="mt-1 text-[11px] text-muted">
                      {item.width && item.height
                        ? `${item.width}×${item.height}`
                        : ""}
                      {item.size ? ` · ${formatSize(item.size)}` : ""}
                    </p>
                    <p className="text-[11px] text-muted">
                      {formatDateTimeBn(item.createdAt)}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => copyUrl(item)}
                    className={`inline-flex w-full items-center justify-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold transition-colors ${
                      copiedId === item.id
                        ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                        : "border-line bg-white text-ink hover:border-brand hover:text-brand"
                    }`}
                  >
                    {copiedId === item.id ? (
                      <>
                        <Check className="h-3.5 w-3.5" />
                        কপি হয়েছে
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        URL কপি করুন
                      </>
                    )}
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
