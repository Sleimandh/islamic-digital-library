import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BookGrid } from "@/components/BookCard";
import { CardDecks } from "@/components/CardDecks";
import { LearningMedallion } from "@/components/LearningMedallion";
import { TestCallout } from "@/components/TestCallout";
import { VideoGrid } from "@/components/VideoGrid";
import { EmptyState, PageHeader, Pagination, SectionHeading } from "@/components/ui";
import { LEVELS, levelUrl, parseLevel, testName } from "@/lib/learning";
import { buildHref, pageNum } from "@/lib/params";
import { PAGE_SIZE, getBooksByIds, getCategoryContext, getLearningCards, getSectionLevels } from "@/lib/queries";

type Props = PageProps<"/categories/[slug]/levels/[level]">;

async function load(params: Props["params"]) {
  const { slug, level: raw } = await params;
  const level = parseLevel(raw);
  const ctx = level && (await getCategoryContext(slug));
  return ctx && ctx.isSubject ? { ...ctx, info: LEVELS[level - 1] } : null;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const data = await load(params);
  if (!data) return {};
  const { cat, info } = data;
  return {
    title: `${cat.name}: ${info.name} (${info.label})`,
    description: `كتب وشروح ${info.name} في قسم ${cat.name}. ${info.description}`,
    alternates: { canonical: levelUrl(cat.slug, info.level) },
  };
}

export default async function LevelPage({ params, searchParams }: Props) {
  const data = await load(params);
  if (!data) notFound();
  const { cat, crumbs, info } = data;
  const page = pageNum(await searchParams);
  const [all, allCards] = await Promise.all([getSectionLevels(cat.id), page === 1 ? getLearningCards(cat.id) : []]);
  const cards = allCards.filter((c) => c.level === info.level);
  const ids = all.books.filter((b) => b.level === info.level).map((b) => b.book_id);
  const videos = all.videos.filter((v) => v.level === info.level);
  const audio = all.audio.filter((v) => v.level === info.level);
  const books = await getBooksByIds(ids.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE));
  const url = levelUrl(cat.slug, info.level);

  return (
    <>
      <PageHeader
        title={`${cat.name}: ${info.name}`}
        subtitle={info.description}
        breadcrumbs={[...crumbs, { href: url, label: info.name }]}
        aside={<div className="hidden lg:block"><LearningMedallion slug={cat.slug} shared className="mx-auto w-56" /></div>}
      />
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
        <nav aria-label="المستويات" className="mb-10 grid grid-cols-3 gap-2 rounded-2xl border border-gold-200 bg-white p-1.5 text-center">
          {LEVELS.map((l) => (
            <Link key={l.level} href={levelUrl(cat.slug, l.level)} aria-current={l.level === info.level ? "page" : undefined}
              className={`rounded-xl px-2 py-2.5 transition ${l.level === info.level ? "bg-brand-800 text-white" : "text-brand-900 hover:bg-brand-50"}`}>
              <span className="block font-display font-bold sm:text-lg">{l.name}</span>
              <span className="block text-xs opacity-75">{l.label}</span>
            </Link>
          ))}
        </nav>
        {page === 1 && (
          <section className="mb-14">
            <SectionHeading title="شروح المستوى" />
            {videos.length ? <VideoGrid videos={videos} /> : <EmptyState title="ستُضاف شروح هذا المستوى قريباً" />}
          </section>
        )}
        {page === 1 && audio.length > 0 && (
          <section className="mb-14">
            <SectionHeading title="كتب المستوى المسموعة" />
            <VideoGrid videos={audio} />
          </section>
        )}
        <section className="mb-14">
          <SectionHeading title="كتب المستوى" />
          {books.length ? <BookGrid books={books} priorityCount={6} /> : <EmptyState title="ستُضاف كتب هذا المستوى قريباً" />}
          <Pagination page={page} total={ids.length} pageSize={PAGE_SIZE} makeHref={(p) => buildHref(url, { page: p })} />
        </section>
        {cards.length > 0 && (
          <section className="mb-14">
            <SectionHeading title="بطاقات المستوى" subtitle="اقرأ السؤال، واستحضر الجواب، ثم اقلب البطاقة لتتأكد" />
            <div className="mx-auto max-w-3xl"><CardDecks key={info.level} cards={cards} /></div>
          </section>
        )}
        <TestCallout category={cat} test={info.level} title={testName(info.level)} text="أنهيت هذا المستوى؟ اختبر ما تعلّمته" />
      </div>
    </>
  );
}
