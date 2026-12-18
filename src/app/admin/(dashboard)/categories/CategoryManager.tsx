"use client";

import { useMemo, useState, type FormEvent } from "react";
import {
  Check,
  FolderTree,
  Pencil,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import {
  createCategoryAction,
  deleteCategoryAction,
  updateCategoryAction,
} from "./actions";
import type { Category } from "@/lib/types";

type CategoryRow = Category & { articleCount: number };

const inputClass =
  "w-full rounded-lg border border-line bg-white px-3.5 py-2.5 text-sm text-ink outline-none transition-colors placeholder:text-muted/60 focus:border-brand focus:ring-2 focus:ring-brand/10";

const labelClass = "mb-1.5 block text-xs font-semibold text-ink";

function CategoryForm({
  category,
  parents,
  onCancel,
}: {
  category?: CategoryRow;
  parents: CategoryRow[];
  onCancel?: () => void;
}) {
  const isEdit = Boolean(category);
  const hasChildren = useMemo(
    () =>
      category
        ? parents.some((item) => item.parentId === category.id)
        : false,
    [category, parents],
  );

  const parentOptions = parents.filter(
    (item) => item.parentId === null && item.id !== category?.id,
  );

  return (
    <form
      action={isEdit ? updateCategoryAction : createCategoryAction}
      className="space-y-4 rounded-xl border border-brand/20 bg-[#fffdfa] p-5"
    >
      {category ? <input type="hidden" name="id" value={category.id} /> : null}

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor={`name-${category?.id ?? "new"}`} className={labelClass}>
            বিভাগের নাম
          </label>
          <input
            id={`name-${category?.id ?? "new"}`}
            name="name"
            defaultValue={category?.name ?? ""}
            required
            maxLength={80}
            placeholder="যেমন: রাজনীতি"
            className={inputClass}
          />
        </div>
        <div>
          <label htmlFor={`slug-${category?.id ?? "new"}`} className={labelClass}>
            স্লাগ
          </label>
          <input
            id={`slug-${category?.id ?? "new"}`}
            name="slug"
            defaultValue={category?.slug ?? ""}
            maxLength={90}
            placeholder="rajniti"
            className={`${inputClass} font-mono text-xs`}
          />
          <p className="mt-1 text-[11px] text-muted">
            খালি রাখলে স্বয়ংক্রিয়ভাবে তৈরি হবে।
          </p>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label
            htmlFor={`parent-${category?.id ?? "new"}`}
            className={labelClass}
          >
            মূল বিভাগ
          </label>
          <select
            id={`parent-${category?.id ?? "new"}`}
            name="parentId"
            defaultValue={category?.parentId ?? ""}
            disabled={hasChildren}
            className={`${inputClass} disabled:bg-[#f5f3ef] disabled:text-muted`}
          >
            <option value="">মূল বিভাগ (শীর্ষস্তর)</option>
            {parentOptions.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </select>
          {hasChildren ? (
            <p className="mt-1 text-[11px] text-amber-700">
              উপবিভাগ থাকায় এই বিভাগকে সরানো যাবে না।
            </p>
          ) : null}
        </div>
        <div>
          <label
            htmlFor={`order-${category?.id ?? "new"}`}
            className={labelClass}
          >
            প্রদর্শন ক্রম
          </label>
          <input
            id={`order-${category?.id ?? "new"}`}
            name="displayOrder"
            type="number"
            defaultValue={category?.displayOrder ?? 0}
            className={inputClass}
          />
        </div>
      </div>

      <div>
        <label
          htmlFor={`description-${category?.id ?? "new"}`}
          className={labelClass}
        >
          বিবরণ
        </label>
        <textarea
          id={`description-${category?.id ?? "new"}`}
          name="description"
          defaultValue={category?.description ?? ""}
          rows={2}
          maxLength={300}
          placeholder="বিভাগের সংক্ষিপ্ত বিবরণ (ঐচ্ছিক)"
          className={`${inputClass} resize-y leading-6`}
        />
      </div>

      <div className="flex flex-wrap items-center gap-5">
        <label className="flex cursor-pointer items-center gap-2 text-sm text-ink">
          <input
            type="checkbox"
            name="showInMenu"
            defaultChecked={category?.showInMenu ?? true}
            className="h-4 w-4 accent-[#b80000]"
          />
          মেনুতে দেখান
        </label>
        <label className="flex cursor-pointer items-center gap-2 text-sm text-ink">
          <input
            type="checkbox"
            name="isActive"
            defaultChecked={category?.isActive ?? true}
            className="h-4 w-4 accent-[#b80000]"
          />
          সক্রিয়
        </label>
      </div>

      <div className="flex items-center gap-2">
        <button
          type="submit"
          className="inline-flex items-center gap-2 rounded-lg bg-brand px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand-dark"
        >
          <Check className="h-4 w-4" />
          {isEdit ? "হালনাগাদ করুন" : "বিভাগ যোগ করুন"}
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

export default function CategoryManager({
  categories,
}: {
  categories: CategoryRow[];
}) {
  const [creating, setCreating] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);

  const rows = useMemo(() => {
    const ordered: Array<{ category: CategoryRow; depth: number }> = [];
    const seen = new Set<number>();

    const topLevel = categories.filter((item) => item.parentId === null);
    for (const parent of topLevel) {
      ordered.push({ category: parent, depth: 0 });
      seen.add(parent.id);
      for (const child of categories.filter(
        (item) => item.parentId === parent.id,
      )) {
        ordered.push({ category: child, depth: 1 });
        seen.add(child.id);
      }
    }
    for (const category of categories) {
      if (!seen.has(category.id)) {
        ordered.push({ category, depth: 1 });
      }
    }
    return ordered;
  }, [categories]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-sm text-muted">
          <FolderTree className="h-4 w-4 text-brand" />
          {rows.length}টি বিভাগ
        </div>
        <button
          type="button"
          onClick={() => {
            setCreating((value) => !value);
            setEditingId(null);
          }}
          className="inline-flex items-center gap-2 rounded-lg bg-brand px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand-dark"
        >
          {creating ? <X className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
          {creating ? "ফর্ম বন্ধ করুন" : "নতুন বিভাগ"}
        </button>
      </div>

      {creating ? (
        <CategoryForm
          parents={categories}
          onCancel={() => setCreating(false)}
        />
      ) : null}

      <div className="overflow-hidden rounded-xl border border-line bg-white">
        {rows.length === 0 ? (
          <p className="px-5 py-10 text-center text-sm text-muted">
            কোনো বিভাগ নেই। উপরের বোতাম থেকে প্রথম বিভাগ তৈরি করুন।
          </p>
        ) : (
          <ul className="divide-y divide-line">
            {rows.map(({ category, depth }) => {
              const isEditing = editingId === category.id;
              const hasChildren = categories.some(
                (item) => item.parentId === category.id,
              );
              return (
                <li key={category.id} className="px-4 py-3.5 sm:px-5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div
                      className={`flex min-w-0 flex-1 items-start gap-2.5 ${
                        depth > 0 ? "pl-5 sm:pl-8" : ""
                      }`}
                    >
                      <span
                        className={`mt-1 h-2 w-2 shrink-0 rounded-full ${
                          category.isActive ? "bg-brand" : "bg-stone-300"
                        }`}
                        aria-hidden
                      />
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="font-serif text-base font-bold text-ink">
                            {category.name}
                          </p>
                          {!category.isActive ? (
                            <span className="rounded-full bg-stone-100 px-2 py-0.5 text-[10px] font-semibold text-stone-600">
                              নিষ্ক্রিয়
                            </span>
                          ) : null}
                          {!category.showInMenu ? (
                            <span className="rounded-full bg-stone-100 px-2 py-0.5 text-[10px] font-semibold text-stone-600">
                              মেনুতে নেই
                            </span>
                          ) : null}
                          {hasChildren ? (
                            <span className="rounded-full bg-sky-50 px-2 py-0.5 text-[10px] font-semibold text-sky-700">
                              মূল বিভাগ
                            </span>
                          ) : null}
                        </div>
                        <p className="mt-0.5 text-[11px] text-muted">
                          <span className="font-mono">{category.slug}</span>
                          {" · "}
                          {category.articleCount}টি সংবাদ
                          {" · "}
                          ক্রম {category.displayOrder}
                        </p>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          setEditingId(isEditing ? null : category.id)
                        }
                        className={`inline-flex h-8 w-8 items-center justify-center rounded-lg border transition-colors ${
                          isEditing
                            ? "border-brand bg-brand text-white"
                            : "border-line text-muted hover:border-brand hover:text-brand"
                        }`}
                        aria-label={`${category.name} সম্পাদনা করুন`}
                        title="সম্পাদনা"
                      >
                        {isEditing ? (
                          <X className="h-3.5 w-3.5" />
                        ) : (
                          <Pencil className="h-3.5 w-3.5" />
                        )}
                      </button>
                      <form
                        action={deleteCategoryAction}
                        onSubmit={(event: FormEvent<HTMLFormElement>) => {
                          if (
                            !window.confirm(
                              `“${category.name}” বিভাগটি মুছে ফেলতে চান?`,
                            )
                          ) {
                            event.preventDefault();
                          }
                        }}
                      >
                        <input type="hidden" name="id" value={category.id} />
                        <button
                          type="submit"
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-line text-muted transition-colors hover:border-red-200 hover:text-red-700"
                          aria-label={`${category.name} মুছে ফেলুন`}
                          title="মুছে ফেলুন"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </form>
                    </div>
                  </div>

                  {isEditing ? (
                    <div className="mt-4">
                      <CategoryForm
                        category={category}
                        parents={categories}
                        onCancel={() => setEditingId(null)}
                      />
                    </div>
                  ) : null}
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
