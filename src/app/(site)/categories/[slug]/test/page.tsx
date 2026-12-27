import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Quiz } from "@/components/Quiz";
import { ChevronLeft } from "@/components/icons";
import { EmptyState, PageHeader } from "@/components/ui";
import { formatNumber } from "@/lib/arabic";
import { LEVELS, PART_SIZE, PLACEMENT_SIZE, testName, testUrl } from "@/lib/learning";
import { shortSectionName } from "@/lib/learning-sections";
import { getCategoryContext, getQuizCounts, getQuizQuestions } from "@/lib/queries";

type Props = PageProps<"/categories/[slug]/test">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const ctx = await getCategoryContext((await params).slug);
  if (!ctx) return {};
  const name = shortSectionName(ctx.cat.name);
  return {
    title: `اختبر معلوماتك: ${name}`,
    description: `اختبر معلوماتك في ${name} بأسئلة اختيار من متعدد، مع النتيجة والإجابات الصحيحة.`,
    alternates: { canonical: testUrl(ctx.cat.slug) },
  };
}

/** أقسام طلب العلم: قائمة بالاختبار التمهيدي واختبارات المستويات. وبقية التصنيفات: اختبارها مباشرة. */
export default async function TestPage({ params }: Props) {
  const ctx = await getCategoryContext((await params).slug);
  if (!ctx) notFound();
  const { cat, crumbs, isSubject } = ctx;
  const name = shortSectionName(cat.name);
  const header = (
    <PageHeader
      title={`اختبر معلوماتك: ${name}`}
      subtitle={isSubject ? "ابدأ بالاختبار التمهيدي لتعرف مستواك، ثم اختبر نفسك في كل مستوى." : `أسئلة اختيار من متعدد في قسم «${cat.name}».`}
      breadcrumbs={[...crumbs, { href: testUrl(cat.slug), label: "اختبر معلوماتك" }]}
    />
  );

  if (!isSubject) {
    const questions = await getQuizQuestions(cat.id, 0);
    return (
      <>
        {header}
        <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
          {questions.length
            ? <Quiz title={`اختبار ${name}`} questions={questions} back={{ href: `/categories/${cat.slug}`, label: "العودة إلى القسم" }} />
            : <EmptyState title="ستُضاف أسئلة هذا الاختبار قريباً"><Link href={`/categories/${cat.slug}`} className="font-semibold text-brand-700 hover:underline">العودة إلى القسم</Link></EmptyState>}
        </div>
      </>
    );
  }

  const counts = await getQuizCounts(cat.id);
  const placementReady = counts[0] >= PLACEMENT_SIZE;
  return (
    <>
      {header}
      <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
        <Link href={testUrl(cat.slug, 0)} data-reveal className="learning-panel learning-tile block rounded-3xl px-6 py-9 text-center text-white sm:py-11">
          <span className="text-sm font-semibold text-gold-200">ابدأ من هنا</span>
          <span className="mt-1 block font-display text-3xl font-bold sm:text-4xl">{testName(0)}</span>
          <span className="mt-3 block text-brand-100/90">{formatNumber(PLACEMENT_SIZE)} سؤالاً من اختيار متعدد تحدد مستواك في {name}</span>
          <span className="mt-6 inline-block rounded-full bg-gold-400 px-7 py-2.5 font-bold text-brand-950">{placementReady ? "حدّد مستواك" : "قريباً"}</span>
        </Link>
        <ol className="mt-5 grid gap-4 sm:grid-cols-3 sm:gap-5">
          {LEVELS.map(({ level, label }) => (
            <li key={level} data-reveal>
              <Link href={testUrl(cat.slug, level)} className="learning-tile group flex h-full items-center justify-between gap-3 rounded-3xl border border-gold-400 bg-white p-5 hover:border-gold-400 hover:shadow-xl sm:flex-col sm:items-start sm:p-6">
                <span>
                  <span className="block text-sm font-semibold text-gold-700">{label}</span>
                  <span className="mt-1 block font-display text-2xl font-bold text-brand-900">{testName(level)}</span>
                </span>
                <span className="flex shrink-0 items-center gap-2 text-sm text-muted sm:mt-3">
                  {counts[level] ? `عدد الأسئلة: ${formatNumber(counts[level])}${counts[level] > PART_SIZE ? ` في ${formatNumber(Math.ceil(counts[level] / PART_SIZE))} أجزاء` : ""}` : "قريباً"} <ChevronLeft width={18} height={18} />
                </span>
              </Link>
            </li>
          ))}
        </ol>
      </div>
    </>
  );
}
