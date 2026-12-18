import type { Metadata } from "next";
import { redirect } from "next/navigation";
import MediaManager from "./MediaManager";
import { listMedia } from "@/lib/admin";
import { requireUser } from "@/lib/auth";

export const metadata: Metadata = {
  title: "মিডিয়া লাইব্রেরি",
};

export const dynamic = "force-dynamic";

export default async function AdminMediaPage() {
  const user = await requireUser();
  if (user.role === "REPORTER") redirect("/admin");

  const media = await listMedia(120);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-2xl font-extrabold text-ink sm:text-3xl">
          মিডিয়া লাইব্রেরি
        </h1>
        <p className="mt-1.5 text-sm text-muted">
          সংবাদের ছবি আপলোড করুন ও আগের ছবির ঠিকানা কপি করুন।
        </p>
      </div>
      <MediaManager media={media} />
    </div>
  );
}
