"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  CalendarClock,
  ExternalLink,
  FolderTree,
  Image as ImageIcon,
  LayoutDashboard,
  Loader2,
  LogOut,
  Menu,
  Newspaper,
  Plus,
  Settings,
  Users,
  X,
} from "lucide-react";
import type { AuthUser, Role } from "@/lib/types";
import { ROLE_LABELS } from "@/lib/types";

interface NavItem {
  href: string;
  label: string;
  icon: typeof LayoutDashboard;
  roles: Role[];
  isActive: (pathname: string) => boolean;
}

const ALL_ROLES: Role[] = ["ADMIN", "EDITOR", "REPORTER"];
const EDITORIAL_ROLES: Role[] = ["ADMIN", "EDITOR"];

const NAV_ITEMS: NavItem[] = [
  {
    href: "/admin",
    label: "ড্যাশবোর্ড",
    icon: LayoutDashboard,
    roles: ALL_ROLES,
    isActive: (pathname) => pathname === "/admin",
  },
  {
    href: "/admin/articles",
    label: "সংবাদসমূহ",
    icon: Newspaper,
    roles: ALL_ROLES,
    isActive: (pathname) =>
      pathname === "/admin/articles" || /^\/admin\/articles\/\d+/.test(pathname),
  },
  {
    href: "/admin/articles/new",
    label: "নতুন সংবাদ",
    icon: Plus,
    roles: ALL_ROLES,
    isActive: (pathname) => pathname === "/admin/articles/new",
  },
  {
    href: "/admin/categories",
    label: "বিভাগসমূহ",
    icon: FolderTree,
    roles: EDITORIAL_ROLES,
    isActive: (pathname) => pathname.startsWith("/admin/categories"),
  },
  {
    href: "/admin/media",
    label: "মিডিয়া লাইব্রেরি",
    icon: ImageIcon,
    roles: EDITORIAL_ROLES,
    isActive: (pathname) => pathname.startsWith("/admin/media"),
  },
  {
    href: "/admin/users",
    label: "ব্যবহারকারী",
    icon: Users,
    roles: ["ADMIN"],
    isActive: (pathname) => pathname.startsWith("/admin/users"),
  },
  {
    href: "/admin/settings",
    label: "সাইট সেটিংস",
    icon: Settings,
    roles: ["ADMIN"],
    isActive: (pathname) => pathname.startsWith("/admin/settings"),
  },
];

const ROLE_BADGE: Record<Role, string> = {
  ADMIN: "bg-brand/10 text-brand",
  EDITOR: "bg-sky-50 text-sky-700",
  REPORTER: "bg-amber-50 text-amber-700",
};

export default function AdminShell({
  user,
  children,
}: {
  user: AuthUser;
  children: ReactNode;
}) {
  const pathname = usePathname() ?? "/admin";
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const items = NAV_ITEMS.filter((item) => item.roles.includes(user.role));

  async function logout() {
    if (loggingOut) return;
    setLoggingOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } finally {
      router.replace("/admin/login");
      router.refresh();
    }
  }

  const initial = user.name.trim().charAt(0) || "খ";

  return (
    <div className="min-h-screen bg-[#f5f3ef]">
      {open ? (
        <button
          type="button"
          aria-label="মেনু বন্ধ করুন"
          onClick={() => setOpen(false)}
          className="fixed inset-0 z-40 bg-black/50 lg:hidden"
        />
      ) : null}

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-64 transform flex-col bg-ink text-white transition-transform duration-200 lg:translate-x-0 ${
          open ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex h-16 items-center justify-between border-b border-white/10 px-5">
          <Link
            href="/admin"
            onClick={() => setOpen(false)}
            className="font-serif text-2xl font-extrabold leading-none text-white"
          >
            খবরপত্র
          </Link>
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label="সাইডবার বন্ধ করুন"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-white/70 hover:bg-white/10 hover:text-white lg:hidden"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
          <p className="px-3 pb-2 text-[10px] font-bold uppercase tracking-wider text-white/35">
            ব্যবস্থাপনা
          </p>
          {items.map((item) => {
            const Icon = item.icon;
            const active = item.isActive(pathname);
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setOpen(false)}
                className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                  active
                    ? "bg-brand text-white"
                    : "text-white/70 hover:bg-white/10 hover:text-white"
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                {item.label}
              </Link>
            );
          })}

          <div className="pt-4">
            <p className="px-3 pb-2 text-[10px] font-bold uppercase tracking-wider text-white/35">
              ওয়েবসাইট
            </p>
            <Link
              href="/"
              target="_blank"
              className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-white/70 transition-colors hover:bg-white/10 hover:text-white"
            >
              <ExternalLink className="h-4 w-4 shrink-0" />
              সাইট দেখুন
            </Link>
          </div>
        </nav>

        <div className="border-t border-white/10 p-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/10 font-serif text-base font-bold text-white">
              {initial}
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-white">
                {user.name}
              </p>
              <p className="truncate text-xs text-white/50">{user.email}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={logout}
            disabled={loggingOut}
            className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-lg border border-white/15 px-3 py-2 text-xs font-semibold text-white/80 transition-colors hover:border-white/30 hover:bg-white/10 hover:text-white disabled:opacity-60"
          >
            {loggingOut ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <LogOut className="h-3.5 w-3.5" />
            )}
            লগআউট
          </button>
        </div>
      </aside>

      <div className="lg:pl-64">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-line bg-white/95 px-4 backdrop-blur sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setOpen(true)}
              aria-label="মেনু খুলুন"
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-line text-ink hover:border-brand hover:text-brand lg:hidden"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div className="flex items-center gap-2 text-sm text-muted">
              <CalendarClock className="hidden h-4 w-4 sm:block" />
              <span className="hidden sm:inline">কর্মী পোর্টাল</span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <span
              className={`hidden rounded-full px-2.5 py-1 text-[11px] font-bold sm:inline-flex ${ROLE_BADGE[user.role]}`}
            >
              {ROLE_LABELS[user.role]}
            </span>
            <Link
              href="/"
              target="_blank"
              className="hidden items-center gap-1.5 text-xs font-medium text-muted transition-colors hover:text-brand sm:inline-flex"
            >
              সাইট দেখুন
              <ExternalLink className="h-3.5 w-3.5" />
            </Link>
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-ink font-serif text-sm font-bold text-white">
              {initial}
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          {children}
        </main>
      </div>
    </div>
  );
}
