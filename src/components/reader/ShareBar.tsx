"use client";

import { useState } from "react";
import { Check, Link2, Share2 } from "lucide-react";

interface ShareBarProps {
  title: string;
  url: string;
}

export default function ShareBar({ title, url }: ShareBarProps) {
  const [copied, setCopied] = useState(false);

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      window.prompt("লিংক কপি করুন:", url);
    }
  };

  const nativeShare = async () => {
    if (typeof navigator !== "undefined" && navigator.share) {
      try {
        await navigator.share({ title, url });
      } catch {
        // User cancelled the share sheet.
      }
    } else {
      await copyLink();
    }
  };

  const encodedUrl = encodeURIComponent(url);
  const encodedTitle = encodeURIComponent(title);

  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="mr-1 text-xs font-semibold text-muted">শেয়ার করুন:</span>
      <button
        type="button"
        onClick={nativeShare}
        aria-label="শেয়ার করুন"
        title="শেয়ার করুন"
        className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-line bg-white text-ink transition-colors hover:border-brand hover:bg-brand hover:text-white"
      >
        <Share2 className="h-4 w-4" />
      </button>
      <button
        type="button"
        onClick={copyLink}
        aria-label="লিংক কপি করুন"
        title="লিংক কপি করুন"
        className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-line bg-white text-ink transition-colors hover:border-brand hover:bg-brand hover:text-white"
      >
        {copied ? (
          <Check className="h-4 w-4 text-emerald-600" />
        ) : (
          <Link2 className="h-4 w-4" />
        )}
      </button>
      <a
        href={`https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="ফেসবুকে শেয়ার করুন"
        title="ফেসবুকে শেয়ার করুন"
        className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-line bg-white font-serif text-base font-bold text-ink transition-colors hover:border-[#1877f2] hover:bg-[#1877f2] hover:text-white"
      >
        f
      </a>
      <a
        href={`https://wa.me/?text=${encodedTitle}%20${encodedUrl}`}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="হোয়াটসঅ্যাপে শেয়ার করুন"
        title="হোয়াটসঅ্যাপে শেয়ার করুন"
        className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-line bg-white text-ink transition-colors hover:border-[#25d366] hover:bg-[#25d366] hover:text-white"
      >
        <svg
          viewBox="0 0 24 24"
          className="h-4 w-4"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
        </svg>
      </a>
      <a
        href={`https://twitter.com/intent/tweet?text=${encodedTitle}&url=${encodedUrl}`}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="এক্স-এ শেয়ার করুন"
        title="এক্স-এ শেয়ার করুন"
        className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-line bg-white font-sans text-sm font-bold text-ink transition-colors hover:border-ink hover:bg-ink hover:text-white"
      >
        X
      </a>
    </div>
  );
}
