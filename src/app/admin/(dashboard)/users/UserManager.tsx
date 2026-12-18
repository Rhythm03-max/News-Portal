"use client";

import { useState } from "react";
import {
  Check,
  Pencil,
  Plus,
  ShieldCheck,
  UserPlus,
  X,
} from "lucide-react";
import { createUserAction, updateUserAction } from "./actions";
import {
  ROLE_LABELS,
  type AdminUserRow,
  type Role,
} from "@/lib/types";

const inputClass =
  "w-full rounded-lg border border-line bg-white px-3.5 py-2.5 text-sm text-ink outline-none transition-colors placeholder:text-muted/60 focus:border-brand focus:ring-2 focus:ring-brand/10 disabled:bg-[#f5f3ef] disabled:text-muted";

const labelClass = "mb-1.5 block text-xs font-semibold text-ink";

const ROLE_BADGE: Record<Role, string> = {
  ADMIN: "bg-brand/10 text-brand",
  EDITOR: "bg-sky-50 text-sky-700",
  REPORTER: "bg-amber-50 text-amber-700",
};

const ROLE_HINT: Record<Role, string> = {
  ADMIN: "সব কিছু: সংবাদ, বিভাগ, মিডিয়া, ব্যবহারকারী ও সেটিংস।",
  EDITOR: "সংবাদ প্রকাশ, বিভাগ ও মিডিয়া ব্যবস্থাপনা। ব্যবহারকারী ও সেটিংস নয়।",
  REPORTER: "নিজের খসড়া ও পর্যালোচনার জন্য জমা দেওয়া সংবাদ।",
};

function UserForm({
  user,
  isSelf,
  onCancel,
}: {
  user?: AdminUserRow;
  isSelf?: boolean;
  onCancel?: () => void;
}) {
  const isEdit = Boolean(user);
  const key = user?.id ?? "new";

  return (
    <form
      action={isEdit ? updateUserAction : createUserAction}
      className="space-y-4 rounded-xl border border-brand/20 bg-[#fffdfa] p-5"
    >
      {user ? <input type="hidden" name="id" value={user.id} /> : null}

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor={`user-name-${key}`} className={labelClass}>
            পূর্ণ নাম
          </label>
          <input
            id={`user-name-${key}`}
            name="name"
            defaultValue={user?.name ?? ""}
            required
            maxLength={100}
            placeholder="যেমন: রহিম উদ্দিন"
            className={inputClass}
          />
        </div>
        <div>
          <label htmlFor={`user-email-${key}`} className={labelClass}>
            ইমেইল
          </label>
          <input
            id={`user-email-${key}`}
            name="email"
            type="email"
            defaultValue={user?.email ?? ""}
            required
            maxLength={160}
            placeholder="name@khoborpotro.local"
            className={inputClass}
          />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor={`user-role-${key}`} className={labelClass}>
            ভূমিকা
          </label>
          <select
            id={`user-role-${key}`}
            name="role"
            defaultValue={user?.role ?? "REPORTER"}
            disabled={isSelf}
            className={inputClass}
          >
            <option value="REPORTER">প্রতিবেদক</option>
            <option value="EDITOR">সম্পাদক</option>
            <option value="ADMIN">অ্যাডমিন</option>
          </select>
          {isSelf ? (
            <p className="mt-1 text-[11px] text-amber-700">
              নিজের ভূমিকা পরিবর্তন করা যাবে না।
            </p>
          ) : (
            <p className="mt-1 text-[11px] text-muted">
              {ROLE_HINT[user?.role ?? "REPORTER"]}
            </p>
          )}
        </div>
        <div>
          <label htmlFor={`user-password-${key}`} className={labelClass}>
            {isEdit ? "নতুন পাসওয়ার্ড (ঐচ্ছিক)" : "পাসওয়ার্ড"}
          </label>
          <input
            id={`user-password-${key}`}
            name="password"
            type="password"
            autoComplete="new-password"
            required={!isEdit}
            minLength={8}
            placeholder={
              isEdit ? "পরিবর্তন না করলে খালি রাখুন" : "কমপক্ষে ৮ অক্ষর"
            }
            className={inputClass}
          />
          {isEdit ? (
            <p className="mt-1 text-[11px] text-muted">
              খালি রাখলে আগের পাসওয়ার্ডই বহাল থাকবে।
            </p>
          ) : null}
        </div>
      </div>

      <div>
        <label htmlFor={`user-bio-${key}`} className={labelClass}>
          পরিচিতি
        </label>
        <textarea
          id={`user-bio-${key}`}
          name="bio"
          defaultValue={user?.bio ?? ""}
          rows={2}
          maxLength={500}
          placeholder="লেখকের সংক্ষিপ্ত পরিচয় (ঐচ্ছিক)"
          className={`${inputClass} resize-y leading-6`}
        />
      </div>

      <label className="flex w-fit cursor-pointer items-center gap-2 text-sm text-ink">
        <input
          type="checkbox"
          name="isActive"
          defaultChecked={user?.isActive ?? true}
          disabled={isSelf}
          className="h-4 w-4 accent-[#b80000] disabled:opacity-50"
        />
        সক্রিয় অ্যাকাউন্ট
        {isSelf ? (
          <span className="text-[11px] text-amber-700">
            (নিজেকে নিষ্ক্রিয় করা যাবে না)
          </span>
        ) : null}
      </label>

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="submit"
          className="inline-flex items-center gap-2 rounded-lg bg-brand px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand-dark"
        >
          {isEdit ? (
            <Check className="h-4 w-4" />
          ) : (
            <UserPlus className="h-4 w-4" />
          )}
          {isEdit ? "হালনাগাদ করুন" : "ব্যবহারকারী যোগ করুন"}
        </button>
        {onCancel ? (
          <button
            type="button"
            onClick={onCancel}
            className="inline-flex items-center gap-2 rounded-lg border border-line bg-white px-4 py-2.5 text-sm font-semibold text-muted transition-colors hover:text-ink"
          >
            <X className="h-4 w-4" />
            বাতিল
          </button>
        ) : null}
      </div>
    </form>
  );
}

export default function UserManager({
  users,
  currentUserId,
}: {
  users: AdminUserRow[];
  currentUserId: number;
}) {
  const [creating, setCreating] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted">{users.length}টি অ্যাকাউন্ট</p>
        <button
          type="button"
          onClick={() => {
            setCreating((value) => !value);
            setEditingId(null);
          }}
          className="inline-flex items-center gap-2 rounded-lg bg-brand px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand-dark"
        >
          {creating ? <X className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
          {creating ? "ফর্ম বন্ধ করুন" : "নতুন ব্যবহারকারী"}
        </button>
      </div>

      {creating ? (
        <UserForm onCancel={() => setCreating(false)} />
      ) : null}

      <div className="space-y-3">
        {users.map((user) => {
          const isSelf = user.id === currentUserId;
          const isEditing = editingId === user.id;
          return (
            <div
              key={user.id}
              className="rounded-xl border border-line bg-white"
            >
              <div className="flex flex-wrap items-start justify-between gap-4 p-5">
                <div className="flex min-w-0 flex-1 items-start gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-ink font-serif text-base font-bold text-white">
                    {user.name.trim().charAt(0) || "খ"}
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-serif text-base font-bold text-ink">
                        {user.name}
                      </p>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${ROLE_BADGE[user.role]}`}
                      >
                        {ROLE_LABELS[user.role]}
                      </span>
                      {isSelf ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-stone-100 px-2 py-0.5 text-[10px] font-semibold text-stone-600">
                          <ShieldCheck className="h-3 w-3" />
                          আপনি
                        </span>
                      ) : null}
                      {!user.isActive ? (
                        <span className="rounded-full bg-stone-100 px-2 py-0.5 text-[10px] font-semibold text-stone-500">
                          নিষ্ক্রিয়
                        </span>
                      ) : null}
                    </div>
                    <p className="mt-0.5 break-all text-xs text-muted">
                      {user.email}
                    </p>
                    {user.bio ? (
                      <p className="mt-1.5 line-clamp-2 text-xs leading-5 text-muted">
                        {user.bio}
                      </p>
                    ) : null}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() =>
                    setEditingId(isEditing ? null : user.id)
                  }
                  className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold transition-colors ${
                    isEditing
                      ? "border-brand bg-brand text-white"
                      : "border-line bg-white text-ink hover:border-brand hover:text-brand"
                  }`}
                >
                  {isEditing ? (
                    <X className="h-3.5 w-3.5" />
                  ) : (
                    <Pencil className="h-3.5 w-3.5" />
                  )}
                  {isEditing ? "বন্ধ করুন" : "সম্পাদনা"}
                </button>
              </div>

              {isEditing ? (
                <div className="border-t border-line p-4 sm:p-5">
                  <UserForm
                    user={user}
                    isSelf={isSelf}
                    onCancel={() => setEditingId(null)}
                  />
                </div>
              ) : null}
            </div>
          );
        })}
      </div>
    </div>
  );
}
