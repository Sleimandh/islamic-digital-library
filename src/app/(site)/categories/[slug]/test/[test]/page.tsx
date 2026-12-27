import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Quiz } from "@/components/Quiz";
import { EmptyState, PageHeader } from "@/components/ui";
import { PLACEMENT_SIZE, parseLevel, testName, testUrl } from "@/lib/learning";
import { shortSectionName } from "@/lib/learning-sections";
import { getCategoryContext, getQuizQuestions } from "@/lib/queries";

type Props = PageProps<"/categories/[slug]/test/[test]">;

/** اختبار من اختبارات أقسام طلب العلم: placement أو رقم المستوى. */
async function load(params: Props["params"]) {
  const { slug, test: raw } = await params;
  const test = raw === "placement" ? 0 : parseLevel(raw);
  if (test === null) return null;
  const ctx = await getCategoryContext(slug);
  return ctx?.isSubject ? { ...ctx, test } : null;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const data = await load(params);
  if (!data) return {};
  const { cat, test } = data;
  return { title: `${testName(test)}: ${shortSectionName(cat.name)}`, alternates: { canonical: testUrl(cat.slug, test) } };
}

export default async function SubjectTestPage({ params }: Props) {
  const data = await load(params);
  if (!data) notFound();
  const { cat, crumbs, test } = data;
  const questions = await getQuizQuestions(cat.id, test);
  const ready = questions.length >= (test === 0 ? PLACEMENT_SIZE : 1);
  const all = testUrl(cat.slug);

  return (
    <>
      <PageHeader
        title={`${testName(test)}: ${shortSectionName(cat.name)}`}
        breadcrumbs={[...crumbs, { href: all, label: "اختبر معلوماتك" }, { href: testUrl(cat.slug, test), label: testName(test) }]}
      />
      <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
        {ready ? (
          <Quiz
            title={testName(test)}
            questions={questions}
            split={test !== 0}
            size={test === 0 ? PLACEMENT_SIZE : undefined}
            placementSlug={test === 0 ? cat.slug : undefined}
            back={{ href: all, label: "كل الاختبارات" }}
          />
        ) : (
          <EmptyState title="ستُضاف أسئلة هذا الاختبار قريباً"><Link href={all} className="font-semibold text-brand-700 hover:underline">كل الاختبارات</Link></EmptyState>
        )}
      </div>
    </>
  );
}
