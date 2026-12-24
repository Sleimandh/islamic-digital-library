import Image from "next/image";
import Link from "next/link";
import { formatNumber } from "@/lib/arabic";
import { categoryIconSrc } from "@/lib/category-tree";
import { FAQIEH_ICON, FAQIEH_NAME, FAQIEH_PATH } from "@/lib/faqieh-tabs";
import type { Category } from "@/lib/types";

/** يعرض التصنيفات بالترتيب المطلوب، مع «مؤلفين» في موضعه (الحادي عشر) كرابط لدليل المؤلفين. */
export function CategoryGrid({ categories, counts, authorCount, gridClassName = "grid-cols-2 sm:grid-cols-3 lg:grid-cols-6" }: { categories: Category[]; counts: Record<number, number>; authorCount?: number; gridClassName?: string }) {
  type Item = { href: string; name: string; count?: number; unit: string; icon: string; special?: boolean };
  const items: Item[] = categories.map((c) => ({
    href: `/categories/${c.slug}`, name: c.name, count: counts[c.id] || 0, unit: "كتاب", icon: categoryIconSrc(c.slug),
  }));
  const authorsItem: Item = { href: "/authors", name: "مؤلفين", count: authorCount ?? 0, unit: "مؤلف", icon: "/icons/categories/authors.svg", special: true };
  // «مؤلفين» يظهر في الشبكة الرئيسية فقط (لا في شبكة التصنيفات الفرعية)
  if (authorCount !== undefined) {
    const idx = categories.findIndex((c) => c.sort_order > 11);
    items.splice(idx === -1 ? items.length : idx, 0, authorsItem);
    // قسم خارجي المحتوى (منصة فقيه)، لا تصنيف كتب، لذلك لا يُحفظ في قاعدة البيانات
    items.unshift({ href: FAQIEH_PATH, name: FAQIEH_NAME, unit: "بحث في الكلام المفرّغ", icon: FAQIEH_ICON, special: true });
  }

  return (
    <div className={`grid gap-3 sm:gap-4 ${gridClassName}`}>
      {items.map((it) => (
        <Link
          key={it.href}
          data-reveal
          href={it.href}
          className={`group relative flex flex-col items-center justify-center overflow-hidden rounded-2xl border px-3 py-6 text-center transition duration-300 ease-out hover:-translate-y-1.5 hover:shadow-xl active:scale-[0.98] ${it.special ? "border-gold-400 bg-gold-100 hover:bg-gold-200/60" : "border-gold-200 bg-white hover:border-gold-400"}`}
        >
          <span className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-brand-800 transition group-hover:bg-brand-700">
            <Image src={it.icon} alt="" width={48} height={48} unoptimized className="h-12 w-12 transition duration-300 ease-out group-hover:scale-115" />
          </span>
          <span className="font-display text-lg font-bold text-brand-900">{it.name}</span>
          <span className="mt-1 text-xs text-muted">{it.count !== undefined && `${formatNumber(it.count)} `}{it.unit}</span>
        </Link>
      ))}
    </div>
  );
}
