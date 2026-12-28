"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Logo } from "@/components/Logo";
import { CloseIcon, HeartIcon, MenuIcon, SearchIcon } from "@/components/icons";
import { FAQIEH_NAME, FAQIEH_PATH } from "@/lib/faqieh-tabs";
import { MUTUN_NAME, MUTUN_PATH } from "@/lib/mutun";
import type { Category } from "@/lib/types";

const NAV = [
  { href: "/", label: "الرئيسية" },
  { href: "/categories", label: "التصنيفات" },
  { href: MUTUN_PATH, label: MUTUN_NAME },
  { href: "/authors", label: "المؤلفون" },
  { href: "/books?sort=newest", label: "أحدث الكتب" },
  { href: "/books?sort=downloads", label: "الأكثر تحميلاً" },
  { href: "/about", label: "من نحن" },
  { href: "/contact", label: "تواصل معنا" },
];

export function Header({ categories }: { categories: Pick<Category, "slug" | "name">[] }) {
  const [open, setOpen] = useState(false);
  const [catsOpen, setCatsOpen] = useState(false);
  const pathname = usePathname();

  const [lastPath, setLastPath] = useState(pathname);
  if (lastPath !== pathname) {
    setLastPath(pathname);
    setOpen(false);
    setCatsOpen(false);
  }

  const isActive = (href: string) => {
    const path = href.split("?")[0];
    return path === "/" || path === "/books" ? pathname === path : pathname.startsWith(path);
  };

  return (
    <header style={{ viewTransitionName: "site-header" }} className="sticky top-0 z-40 border-b border-gold-200/60 bg-paper/95 backdrop-blur supports-[backdrop-filter]:bg-paper/85">
      <div className="mx-auto flex h-18 max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
        <Logo />

        <nav className="hidden items-center gap-1 lg:flex" aria-label="التنقل الرئيسي">
          {NAV.map((item) =>
            item.href === "/categories" ? (
              <div key={item.href} className="relative" onMouseLeave={() => setCatsOpen(false)}>
                <button
                  type="button"
                  onClick={() => setCatsOpen((v) => !v)}
                  onMouseEnter={() => setCatsOpen(true)}
                  aria-expanded={catsOpen}
                  className={`rounded-md px-3 py-2 text-[15px] font-medium transition hover:text-brand-700 ${isActive(item.href) ? "text-brand-700" : "text-ink"}`}
                >
                  {item.label} <span className="text-xs text-gold-600">▾</span>
                </button>
                {catsOpen && (
                  <div className="absolute right-0 top-full w-[34rem] pt-2">
                    <div className="menu-in grid grid-cols-3 gap-1 rounded-xl border border-gold-200 bg-white p-3 shadow-xl">
                      {categories.map((c) => (
                        <Link key={c.slug} href={`/categories/${c.slug}`} className="rounded-md px-3 py-2 text-sm hover:bg-brand-50 hover:text-brand-700">
                          {c.name}
                        </Link>
                      ))}
                      <Link href="/authors" className="rounded-md px-3 py-2 text-sm font-semibold text-gold-700 hover:bg-gold-100">
                        مؤلفين
                      </Link>
                      <Link href={FAQIEH_PATH} className="rounded-md px-3 py-2 text-sm font-semibold text-gold-700 hover:bg-gold-100">
                        {FAQIEH_NAME}
                      </Link>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <Link
                key={item.href}
                href={item.href}
                className={`rounded-md px-3 py-2 text-[15px] font-medium transition hover:text-brand-700 ${isActive(item.href) && item.href !== "/books?sort=downloads" ? "text-brand-700" : "text-ink"}`}
              >
                {item.label}
              </Link>
            ),
          )}
        </nav>

        <div className="flex items-center gap-1">
          <Link href="/search" className="rounded-full p-2.5 text-brand-800 hover:bg-brand-50" aria-label="البحث">
            <SearchIcon />
          </Link>
          <Link href="/favorites" className="rounded-full p-2.5 text-brand-800 hover:bg-brand-50" aria-label="المفضلة">
            <HeartIcon />
          </Link>
          <button
            type="button"
            className="rounded-full p-2.5 text-brand-800 hover:bg-brand-50 lg:hidden"
            onClick={() => setOpen((v) => !v)}
            aria-label={open ? "إغلاق القائمة" : "فتح القائمة"}
            aria-expanded={open}
          >
            {open ? <CloseIcon /> : <MenuIcon />}
          </button>
        </div>
      </div>

      {open && (
        <div className="max-h-[calc(100vh-4.5rem)] overflow-y-auto border-t border-gold-200/60 bg-white lg:hidden">
          <nav className="menu-in mx-auto max-w-7xl px-4 py-3" aria-label="قائمة الجوال">
            {NAV.filter((n) => n.href !== "/categories").map((item) => (
              <Link key={item.href} href={item.href} className="block rounded-md px-3 py-3 font-medium hover:bg-brand-50">
                {item.label}
              </Link>
            ))}
            <Link href="/favorites" className="block rounded-md px-3 py-3 font-medium hover:bg-brand-50">المفضلة</Link>
            <Link href="/suggest" className="block rounded-md px-3 py-3 font-medium hover:bg-brand-50">اقترح كتاباً أو أبلغ عن خطأ</Link>
            <p className="mt-3 px-3 text-sm font-semibold text-gold-700">التصنيفات</p>
            <div className="grid grid-cols-2 gap-1 py-2">
              {categories.map((c) => (
                <Link key={c.slug} href={`/categories/${c.slug}`} className="rounded-md px-3 py-2 text-sm hover:bg-brand-50">
                  {c.name}
                </Link>
              ))}
              <Link href="/authors" className="rounded-md px-3 py-2 text-sm font-semibold text-gold-700 hover:bg-gold-100">مؤلفين</Link>
              <Link href={FAQIEH_PATH} className="rounded-md px-3 py-2 text-sm font-semibold text-gold-700 hover:bg-gold-100">{FAQIEH_NAME}</Link>
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}
