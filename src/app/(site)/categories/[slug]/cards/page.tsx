import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { LevelCards } from "@/components/LevelCards";
import { TestCallout } from "@/components/TestCallout";
import { EmptyState, PageHeader } from "@/components/ui";
import { cardsTitle, cardsUrl } from "@/lib/learning";
import { getCategoryContext, getLearningCards } from "@/lib/queries";

type Props = PageProps<"/categories/[slug]/cards">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const ctx = await getCategoryContext((await params).slug);
  if (!ctx?.isSubject) return {};
  return { title: cardsTitle(ctx.cat), alternates: { canonical: cardsUrl(ctx.cat.slug) } };
}

export default async function CardsPage({ params }: Props) {
  const ctx = await getCategoryContext((await params).slug);
  if (!ctx?.isSubject) notFound();
  const { cat, crumbs } = ctx;
  const cards = await getLearningCards(cat.id);
  const title = cardsTitle(cat);
  return (
    <>
      <PageHeader title={title} subtitle="اقرأ السؤال، واستحضر الجواب، ثم اقلب البطاقة لتتأكد." breadcrumbs={[...crumbs, { href: cardsUrl(cat.slug), label: title }]} />
      <div className="mx-auto max-w-3xl space-y-10 px-4 py-10 sm:px-6">
        {cards.length ? <LevelCards cards={cards} /> : <EmptyState title="ستُضاف البطاقات التعليمية قريباً" />}
        <TestCallout category={cat} text="بعد المراجعة، اختبر ما حفظته" />
      </div>
    </>
  );
}
