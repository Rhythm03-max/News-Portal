import { many } from "./db";
import type { Category, CategoryContext, CategoryNode } from "./types";

interface CategoryRow {
  id: number;
  name: string;
  slug: string;
  parentId: number | null;
  description: string | null;
  displayOrder: number;
  showInMenu: boolean;
  isActive: boolean;
}

export async function getCategories(
  includeInactive = false,
): Promise<Category[]> {
  const rows = await many<CategoryRow>(
    `SELECT id, name, slug, parent_id AS "parentId", description,
            display_order AS "displayOrder", show_in_menu AS "showInMenu",
            is_active AS "isActive"
     FROM categories
     ${includeInactive ? "" : "WHERE is_active = TRUE"}
     ORDER BY display_order ASC, id ASC`,
  );
  return rows;
}

export function buildCategoryTree(categories: Category[]): CategoryNode[] {
  return categories
    .filter((category) => category.parentId === null)
    .map((parent) => ({
      ...parent,
      children: categories
        .filter((child) => child.parentId === parent.id)
        .sort((a, b) => a.displayOrder - b.displayOrder),
    }));
}

export async function getCategoryTree(): Promise<CategoryNode[]> {
  return buildCategoryTree(await getCategories());
}

export async function getCategoryContext(
  slug: string,
): Promise<CategoryContext | null> {
  const categories = await getCategories();
  const category = categories.find((item) => item.slug === slug);
  if (!category) return null;

  const parent = category.parentId
    ? (categories.find((item) => item.id === category.parentId) ?? null)
    : null;
  const children = categories
    .filter((item) => item.parentId === category.id)
    .sort((a, b) => a.displayOrder - b.displayOrder);

  return {
    category,
    parent,
    children,
    scopeIds: [category.id, ...children.map((child) => child.id)],
  };
}
