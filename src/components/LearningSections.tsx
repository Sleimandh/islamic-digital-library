import Link from "next/link";
import { LearningMedallion } from "@/components/LearningMedallion";
import { formatNumber } from "@/lib/arabic";
import { shortSectionName } from "@/lib/learning-sections";
import type { Category } from "@/lib/types";

/** أقسام طلب العلم بأيقونات كبيرة. onDark: داخل اللوحة الخضراء؛ وإلا بطاقات بيضاء في صفحة القسم. */
export function LearningSections({ sections, counts, onDark = false }: { sections: Category[]; counts: Record<number, number>; onDark?: boolean }) {
  return (
    <ul className={`flex flex-wrap justify-center ${onDark ? "gap-y-7 sm:gap-y-9" : "-mx-1.5 gap-y-3 sm:-mx-2.5 sm:gap-y-5"}`}>
      {sections.map((s, i) => (
        <li key={s.id} data-reveal className={onDark ? "w-1/3 px-1 sm:w-1/4 lg:w-1/6" : "w-1/2 px-1.5 sm:w-1/3 sm:px-2.5 lg:w-1/4"}>
          <Link
            href={`/categories/${s.slug}`}
            className={`learning-tile flex h-full flex-col items-center text-center ${onDark ? "rounded-2xl" : "rounded-3xl border border-gold-200 bg-white px-3 pb-6 pt-7 hover:border-gold-400 hover:shadow-xl"}`}
          >
            <LearningMedallion slug={s.slug} index={i} shared className={onDark ? "w-24 sm:w-32 lg:w-36" : "w-32 sm:w-40"} />
            <span className={`mt-3 font-display font-bold leading-snug ${onDark ? "text-lg text-white sm:text-xl" : "text-xl text-brand-900 sm:text-2xl"}`}>
              {onDark ? shortSectionName(s.name) : s.name}
            </span>
            {counts[s.id] > 0 && (
              <span className={`mt-1 text-xs sm:text-sm ${onDark ? "text-gold-200/80" : "text-muted"}`}>{formatNumber(counts[s.id])} كتاب</span>
            )}
          </Link>
        </li>
      ))}
    </ul>
  );
}
