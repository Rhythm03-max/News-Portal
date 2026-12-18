import type { Metadata } from "next";
import { AlertCircle, CheckCircle2 } from "lucide-react";
import UserManager from "./UserManager";
import { listUsers } from "@/lib/admin";
import { requireAdmin } from "@/lib/auth";
import { firstParam } from "@/lib/params";

export const metadata: Metadata = {
  title: "ব্যবহারকারী",
};

export const dynamic = "force-dynamic";

interface UsersPageProps {
  searchParams: Promise<{ ok?: string | string[]; error?: string | string[] }>;
}

export default async function AdminUsersPage({
  searchParams,
}: UsersPageProps) {
  const admin = await requireAdmin();
  const [users, params] = await Promise.all([listUsers(), searchParams]);
  const ok = firstParam(params.ok);
  const error = firstParam(params.error);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-2xl font-extrabold text-ink sm:text-3xl">
          ব্যবহারকারী
        </h1>
        <p className="mt-1.5 text-sm text-muted">
          কর্মী অ্যাকাউন্ট তৈরি করুন, ভূমিকা নির্ধারণ করুন ও পাসওয়ার্ড পরিবর্তন
          করুন।
        </p>
      </div>

      {ok ? (
        <div
          role="status"
          className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm leading-6 text-emerald-800"
        >
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{ok}</span>
        </div>
      ) : null}

      {error ? (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm leading-6 text-red-800"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      ) : null}

      <UserManager users={users} currentUserId={admin.id} />
    </div>
  );
}
