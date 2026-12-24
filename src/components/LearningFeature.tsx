import Link from "next/link";
import { LearningMedallion } from "@/components/LearningMedallion";
import { LearningSections } from "@/components/LearningSections";
import { GoldDust, Ornament } from "@/components/Ornament";
import { Parallax } from "@/components/Parallax";
import { ChevronLeft } from "@/components/icons";
import type { Category } from "@/lib/types";

/** لوحة «طلب العلم الشرعي» البارزة: قسم مستقل يطفو فوق الصفحة، منفصل عن شبكة التصنيفات. */
export function LearningFeature({ category, sections, counts }: { category: Category; sections: Category[]; counts: Record<number, number> }) {
  return (
    <Parallax className="learning-panel relative isolate overflow-hidden rounded-[2rem] text-white sm:rounded-[2.75rem]">
      <section aria-labelledby="learning-title" className="relative px-4 pb-10 pt-8 sm:px-10 sm:pb-14 sm:pt-12">
        <Ornament className="-left-32 -top-40 -z-10 h-[32rem] w-[32rem] opacity-25 sm:h-[40rem] sm:w-[40rem]" />
        <GoldDust />
        <div className="relative flex flex-col-reverse items-center gap-6 md:flex-row md:justify-between md:gap-10 lg:px-6">
          <div className="max-w-2xl text-center md:text-right">
            <h2 id="learning-title" className="font-display text-4xl font-bold leading-tight sm:text-5xl lg:text-6xl">{category.name}</h2>
            {category.description && <p className="mx-auto mt-4 max-w-xl text-base leading-8 text-brand-100/90 sm:text-lg md:mx-0">{category.description}</p>}
            <Link href={`/categories/${category.slug}`} className="shine-button mt-6 inline-flex items-center gap-2 rounded-full px-7 py-3 text-base font-bold text-brand-950 sm:text-lg">
              ابدأ التعلّم <ChevronLeft width={20} height={20} strokeWidth={2.4} />
            </Link>
          </div>
          <div data-depth="18" className="shrink-0">
            <LearningMedallion slug={category.slug} shared className="w-44 sm:w-60 lg:w-72" />
          </div>
        </div>
        <div aria-hidden className="ornament-divider mx-auto my-8 max-w-3xl sm:my-10">۞</div>
        <LearningSections sections={sections} counts={counts} onDark />
      </section>
    </Parallax>
  );
}
