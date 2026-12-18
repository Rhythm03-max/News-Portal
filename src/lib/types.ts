export type Role = "ADMIN" | "EDITOR" | "REPORTER";

export type ArticleStatus =
  | "DRAFT"
  | "PENDING"
  | "PUBLISHED"
  | "SCHEDULED"
  | "ARCHIVED";

export type ArticleAction =
  | "draft"
  | "submit"
  | "publish"
  | "schedule"
  | "archive";

export interface AuthUser {
  id: number;
  name: string;
  email: string;
  role: Role;
}

export interface Category {
  id: number;
  name: string;
  slug: string;
  parentId: number | null;
  description: string | null;
  displayOrder: number;
  showInMenu: boolean;
  isActive: boolean;
}

export interface CategoryNode extends Category {
  children: Category[];
}

export interface CategoryContext {
  category: Category;
  parent: Category | null;
  children: Category[];
  scopeIds: number[];
}

export interface Article {
  id: number;
  title: string;
  subtitle: string | null;
  slug: string;
  summary: string | null;
  contentHtml: string;
  heroImageUrl: string | null;
  heroImageAlt: string | null;
  heroImageCaption: string | null;
  heroImageCredit: string | null;
  categoryId: number;
  categoryName: string;
  categorySlug: string;
  parentCategoryName: string | null;
  parentCategorySlug: string | null;
  authorId: number | null;
  authorName: string;
  byline: string | null;
  tags: string[];
  status: ArticleStatus;
  isBreaking: boolean;
  isFeatured: boolean;
  isLead: boolean;
  isExclusive: boolean;
  views: number;
  readingTime: number;
  seoTitle: string | null;
  seoDescription: string | null;
  publishedAt: string | null;
  scheduledAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface HomeSection {
  category: CategoryNode;
  lead: Article;
  items: Article[];
}

export interface HomeData {
  lead: Article | null;
  secondary: Article[];
  latest: Article[];
  sections: HomeSection[];
  mostRead: Article[];
  breaking: Article[];
  totalPublished: number;
}

export interface SiteSettings {
  siteName: string;
  tagline: string;
  footerText: string;
  contactEmail: string;
  facebookUrl: string;
  youtubeUrl: string;
}

export const ROLE_LABELS: Record<Role, string> = {
  ADMIN: "অ্যাডমিন",
  EDITOR: "সম্পাদক",
  REPORTER: "প্রতিবেদক",
};

export const STATUS_LABELS: Record<ArticleStatus, string> = {
  DRAFT: "ড্রাফট",
  PENDING: "পর্যালোচনায়",
  PUBLISHED: "প্রকাশিত",
  SCHEDULED: "সময়সূচিত",
  ARCHIVED: "আর্কাইভড",
};

export const STATUS_STYLES: Record<ArticleStatus, string> = {
  DRAFT: "bg-stone-100 text-stone-700 border-stone-200",
  PENDING: "bg-amber-50 text-amber-800 border-amber-200",
  PUBLISHED: "bg-emerald-50 text-emerald-800 border-emerald-200",
  SCHEDULED: "bg-sky-50 text-sky-800 border-sky-200",
  ARCHIVED: "bg-stone-100 text-stone-500 border-stone-200",
};

export interface MediaItem {
  id: number;
  url: string;
  filename: string | null;
  originalName: string | null;
  alt: string | null;
  caption: string | null;
  credit: string | null;
  mime: string | null;
  size: number | null;
  width: number | null;
  height: number | null;
  uploadedBy: number | null;
  createdAt: string;
}

export interface AdminUserRow extends AuthUser {
  isActive: boolean;
  bio: string | null;
  createdAt: string;
}
