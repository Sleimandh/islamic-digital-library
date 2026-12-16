import Image from "next/image";
import Link from "next/link";
import { formatNumber } from "@/lib/arabic";
import type { Category } from "@/lib/types";

/** أيقونات SVG مخصصة لكل تصنيف (تُولَّد عبر scripts/build-category-icons.mjs). */
const ICON_SLUGS = new Set([
  "fiqh", "usul-al-fiqh", "arabic-language", "tajweed", "hadith", "mustalah-al-hadith", "ulum-al-tafsir", "aqeedah", "seerah",
  "tafsir", "tazkiyah", "islamic-medicine", "history", "refuting-christians", "refuting-atheists", "refuting-sects", "misc",
]);
const iconSrc = (slug: string) => `/icons/categories/${ICON_SLUGS.has(slug) ? slug : "misc"}.svg`;

/** يعرض التصنيفات بالترتيب المطلوب، مع «مؤلفين» في موضعه (الحادي عشر) كرابط لدليل المؤلفين. */
export function CategoryGrid({ categories, counts, authorCount }: { categories: Category[]; counts: Record<number, number>; authorCount?: number }) {
  type Item = { href: string; name: string; count: number; unit: string; icon: string; special?: boolean };
  const items: Item[] = categories.map((c) => ({
    href: `/categories/${c.slug}`, name: c.name, count: counts[c.id] || 0, unit: "كتاب", icon: iconSrc(c.slug),
  }));
  const authorsItem: Item = { href: "/authors", name: "مؤلفين", count: authorCount ?? 0, unit: "مؤلف", icon: "/icons/categories/authors.svg", special: true };
  const idx = categories.findIndex((c) => c.sort_order > 11);
  items.splice(idx === -1 ? items.length : idx, 0, authorsItem);

  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6 sm:gap-4">
      {items.map((it) => (
        <Link
          key={it.href}
          href={it.href}
          className={`group relative flex flex-col items-center justify-center overflow-hidden rounded-2xl border px-3 py-6 text-center transition hover:-translate-y-0.5 hover:shadow-lg ${it.special ? "border-gold-400 bg-gold-100 hover:bg-gold-200/60" : "border-gold-200 bg-white hover:border-gold-400"}`}
        >
          <span className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-brand-800 transition group-hover:bg-brand-700">
            <Image src={it.icon} alt="" width={48} height={48} unoptimized className="h-12 w-12 transition group-hover:brightness-110" />
          </span>
          <span className="font-display text-lg font-bold text-brand-900">{it.name}</span>
          <span className="mt-1 text-xs text-muted">{formatNumber(it.count)} {it.unit}</span>
        </Link>
      ))}
    </div>
  );
}
