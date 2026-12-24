import Link from "next/link";
import type { ReactNode } from "react";
import { CardsIcon, ChevronLeft, QuizIcon } from "@/components/icons";
import { SectionHeading } from "@/components/ui";
import { formatNumber } from "@/lib/arabic";
import { LEVELS, cardsTitle, cardsUrl, levelUrl, testUrl } from "@/lib/learning";
import { learningEnamel, shortSectionName } from "@/lib/learning-sections";
import type { Category } from "@/lib/types";

/** مدخل القسم من أقسام طلب العلم: مستوياته الثلاثة، والاختبارات، والبطاقات. books وvideos: العدد في كل مستوى. */
export function SubjectHub({ category, books, videos }: { category: Category; books: number[]; videos: number[] }) {
  const [light, dark] = learningEnamel(category.slug);
  const name = shortSectionName(category.name);
  return (
    <section className="mb-14">
      <SectionHeading title="مستويات الدراسة" subtitle="ابدأ بالمستوى الأول ثم ارتقِ، أو اعرف مستواك بالاختبار التمهيدي" />
      <ol className="grid gap-4 sm:grid-cols-3 sm:gap-5">
        {LEVELS.map(({ level, name: levelName, label, description }, i) => (
          <li key={level} data-reveal>
            <Link
              href={levelUrl(category.slug, level)}
              style={{ background: `radial-gradient(circle at 85% 0%, ${light}, ${dark} 85%)` }}
              className="learning-tile group relative flex h-full flex-col overflow-hidden rounded-3xl border border-gold-400 p-5 text-white shadow-lg hover:shadow-2xl sm:p-6"
            >
              <span aria-hidden className="pointer-events-none absolute -bottom-10 left-2 font-display text-[9rem] font-bold leading-none text-white/10">{formatNumber(level)}</span>
              <span className="text-sm font-semibold text-gold-200">{label}</span>
              <span className="mt-1 font-display text-2xl font-bold sm:text-3xl">{levelName}</span>
              <span className="mt-2 text-sm leading-7 text-white/85">{description}</span>
              <span className="relative mt-auto flex items-center justify-between pt-5 text-sm text-gold-200">
                {books[i] || videos[i]
                  ? [books[i] && `${formatNumber(books[i])} كتاب`, videos[i] && `${formatNumber(videos[i])} شرح`].filter(Boolean).join(" · ")
                  : "قريباً"}
                <ChevronLeft className="transition-transform duration-300 group-hover:-translate-x-1" />
              </span>
            </Link>
          </li>
        ))}
      </ol>
      <div className="mt-4 grid gap-4 sm:mt-5 sm:grid-cols-2 sm:gap-5">
        <Tile href={testUrl(category.slug)} icon={<QuizIcon width={34} height={34} />} title="اختبر معلوماتك" text={`اختبار تمهيدي يحدد مستواك في ${name}، ثم اختبار لكل مستوى`} />
        <Tile href={cardsUrl(category.slug)} icon={<CardsIcon width={34} height={34} />} title={cardsTitle(category)} text="راجع واحفظ بالسؤال والجواب، بطاقةً بعد بطاقة" />
      </div>
    </section>
  );
}

function Tile({ href, icon, title, text }: { href: string; icon: ReactNode; title: string; text: string }) {
  return (
    <Link data-reveal href={href} className="learning-tile group flex items-center gap-4 rounded-3xl border border-gold-400 bg-white p-5 hover:border-gold-400 hover:shadow-xl sm:p-6">
      <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-brand-800 text-gold-200 transition-transform duration-300 group-hover:scale-105">{icon}</span>
      <span className="min-w-0">
        <span className="block font-display text-2xl font-bold text-brand-900">{title}</span>
        <span className="mt-1 block text-sm leading-6 text-muted">{text}</span>
      </span>
    </Link>
  );
}
