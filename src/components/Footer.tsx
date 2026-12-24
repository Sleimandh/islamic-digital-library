import Link from "next/link";
import { Logo } from "@/components/Logo";
import { FAQIEH_NAME, FAQIEH_PATH } from "@/lib/faqieh-tabs";
import { SITE_NAME } from "@/lib/env";
import type { Category } from "@/lib/types";

export function Footer({ categories }: { categories: Pick<Category, "slug" | "name">[] }) {
  const year = new Date().getFullYear();
  return (
    <footer className="pattern-bg mt-20 text-brand-100">
      <div data-reveal className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-2 lg:grid-cols-4">
        <div className="space-y-4">
          <Logo light />
          <p className="text-sm leading-7 text-brand-100/80">
            مكتبة رقمية مجانية تجمع أمهات كتب العلوم الشرعية والعربية، وتيسّر الوصول إليها لطلاب العلم والباحثين في كل مكان.
          </p>
        </div>
        <div>
          <h3 className="mb-4 text-lg font-bold text-gold-400">التصنيفات</h3>
          <ul className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
            {categories.slice(0, 10).map((c) => (
              <li key={c.slug}><Link href={`/categories/${c.slug}`} className="hover:text-gold-300">{c.name}</Link></li>
            ))}
          </ul>
        </div>
        <div>
          <h3 className="mb-4 text-lg font-bold text-gold-400">روابط</h3>
          <ul className="space-y-2 text-sm">
            <li><Link href="/about" className="hover:text-gold-300">من نحن</Link></li>
            <li><Link href="/contact" className="hover:text-gold-300">تواصل معنا</Link></li>
            <li><Link href="/suggest" className="hover:text-gold-300">اقترح كتاباً أو مؤلفاً</Link></li>
            <li><Link href="/suggest?type=error" className="hover:text-gold-300">الإبلاغ عن خطأ</Link></li>
            <li><Link href="/authors" className="hover:text-gold-300">دليل المؤلفين</Link></li>
            <li><Link href={FAQIEH_PATH} className="hover:text-gold-300">{FAQIEH_NAME}</Link></li>
            <li><Link href="/books?sort=newest" className="hover:text-gold-300">أحدث الكتب</Link></li>
            <li><Link href="/books?sort=downloads" className="hover:text-gold-300">الأكثر تحميلاً</Link></li>
            <li><Link href="/favorites" className="hover:text-gold-300">مفضلتي</Link></li>
          </ul>
        </div>
        <div>
          <h3 className="mb-4 text-lg font-bold text-gold-400">رسالتنا</h3>
          <p className="font-display text-xl leading-9 text-gold-200">
            «مَن سلكَ طريقًا يلتمسُ فيه علمًا، سهَّل اللهُ له به طريقًا إلى الجنة»
          </p>
          <p className="mt-2 text-xs text-brand-100/70">رواه مسلم</p>
        </div>
      </div>
      <div className="border-t border-white/10">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 px-4 py-5 text-xs text-brand-100/70 sm:flex-row sm:px-6">
          <p>© {year} {SITE_NAME}. جميع الحقوق محفوظة.</p>
          <p>جميع الكتب متاحة للتحميل المجاني لأغراض العلم والتعلّم.</p>
        </div>
      </div>
    </footer>
  );
}
