import Link from "next/link";
import { ChevronLeft, QuizIcon } from "@/components/icons";
import { testUrl } from "@/lib/learning";
import type { Category } from "@/lib/types";

/** شريط «اختبر معلوماتك». بلا test: اختبار التصنيف نفسه. */
export function TestCallout({ category, test, title = "اختبر معلوماتك", text = `أسئلة اختيار من متعدد في قسم «${category.name}»`, className = "" }: {
  category: Pick<Category, "slug" | "name">; test?: number; title?: string; text?: string; className?: string;
}) {
  return (
    <Link
      data-reveal
      href={testUrl(category.slug, test)}
      className={`learning-tile group flex items-center gap-4 rounded-2xl border border-gold-400 bg-gradient-to-l from-gold-100 to-white p-4 hover:shadow-xl sm:px-6 ${className}`}
    >
      <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-brand-800 text-gold-200"><QuizIcon width={26} height={26} /></span>
      <span className="min-w-0 flex-1">
        <span className="block font-display text-xl font-bold text-brand-900">{title}</span>
        <span className="block text-sm text-muted">{text}</span>
      </span>
      <ChevronLeft className="shrink-0 text-gold-600 transition-transform duration-300 group-hover:-translate-x-1" width={24} height={24} />
    </Link>
  );
}
