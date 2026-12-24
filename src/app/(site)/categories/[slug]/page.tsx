import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BookGrid } from "@/components/BookCard";
import { CategoryGrid } from "@/components/CategoryGrid";
import { CategoryHero } from "@/components/CategoryHero";
import { CategoryQuote } from "@/components/CategoryQuote";
import { LearningMedallion } from "@/components/LearningMedallion";
import { LearningSections } from "@/components/LearningSections";
import { VideoGrid } from "@/components/VideoGrid";
import { SearchBar } from "@/components/SearchBar";
import { EmptyState, PageHeader, Pagination, SectionHeading, SortTabs } from "@/components/ui";
import { formatNumber } from "@/lib/arabic";
import { CATEGORY_BANNERS } from "@/lib/category-banners";
import { CATEGORY_QUOTES } from "@/lib/category-quotes";
import { LEARNING_SLUG } from "@/lib/category-tree";
import { buildHref, pageNum, str } from "@/lib/params";
import { PAGE_SIZE, getCategoryById, getCategoryBySlug, getCategoryCounts, getSectionVideos, getSubcategories, searchBooks } from "@/lib/queries";
import type { BookSort } from "@/lib/types";


export async function generateMetadata({ params }: PageProps<"/categories/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const cat = await getCategoryBySlug(slug);
  if (!cat) return {};
  const learning = cat.slug === LEARNING_SLUG || cat.slug.startsWith("learn-");
  return {
    title: learning ? `${cat.name}: كتب وشروح مرئية` : `كتب ${cat.name} PDF`,
    description: cat.description || `تحميل كتب ${cat.name} مجاناً بصيغة PDF.`,
    alternates: { canonical: `/categories/${cat.slug}` },
  };
}

const SORTS = [
  { value: "newest", label: "الأحدث" },
  { value: "downloads", label: "الأكثر تحميلاً" },
  { value: "title", label: "أبجدياً" },
];

export default async function CategoryPage({ params, searchParams }: PageProps<"/categories/[slug]">) {
  const { slug } = await params;
  const sp = await searchParams;
  const cat = await getCategoryBySlug(slug);
  if (!cat) notFound();

  const sort = (SORTS.some((s) => s.value === str(sp, "sort")) ? str(sp, "sort") : "newest") as BookSort;
  const page = pageNum(sp);
  const [{ books, total }, subcategories, parent] = await Promise.all([
    searchBooks({ category: cat.slug, sort, page }),
    getSubcategories(cat.id),
    cat.parent_id ? getCategoryById(cat.parent_id) : Promise.resolve(null),
  ]);
  const isLearningSection = parent?.slug === LEARNING_SLUG;
  const videos = isLearningSection ? await getSectionVideos(cat.id) : [];
  const counts = subcategories.length ? await getCategoryCounts() : {};
  const crumbs = [
    { href: "/categories", label: "التصنيفات" },
    ...(parent ? [{ href: `/categories/${parent.slug}`, label: parent.name }] : []),
    { href: `/categories/${cat.slug}`, label: cat.name },
  ];
  const href = (p: Record<string, string | number>) => buildHref(`/categories/${cat.slug}`, { sort, page, ...p });

  const banner = CATEGORY_BANNERS[cat.slug];
  const quote = CATEGORY_QUOTES[cat.slug];
  const isLearning = isLearningSection || cat.slug === LEARNING_SLUG;
  const aside = quote ? <CategoryQuote quote={quote} />
    : isLearning ? <div className="hidden lg:block"><LearningMedallion slug={cat.slug} shared className="mx-auto w-64" /></div>
    : undefined;

  return (
    <>
      {banner && <CategoryHero banner={banner} />}
      <PageHeader title={cat.name} subtitle={cat.description} breadcrumbs={crumbs} aside={aside}>
        <div className={quote ? "mt-8" : "mt-8 max-w-2xl"}><SearchBar size="md" category={cat.slug} /></div>
      </PageHeader>
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
        {subcategories.length > 0 && (
          <section className="mb-12">
            <h2 className="mb-5 font-display text-2xl font-bold text-brand-900">الأقسام</h2>
            {cat.slug === LEARNING_SLUG
              ? <LearningSections sections={subcategories} counts={counts} />
              : <CategoryGrid categories={subcategories} counts={counts} gridClassName="grid-cols-2 sm:grid-cols-3" />}
          </section>
        )}
        {isLearningSection && page === 1 && (
          <section className="mb-14">
            <SectionHeading title="شروح العلماء" subtitle="دروس مرئية في شرح كتب هذا القسم" />
            {videos.length ? <VideoGrid videos={videos} /> : <EmptyState title="ستُضاف الشروح المرئية قريباً" />}
          </section>
        )}
        {/* الصفحة الرئيسية لطلب العلم مدخل للأقسام فقط، والكتب داخل كل قسم */}
        {cat.slug !== LEARNING_SLUG && (
          <>
            {isLearningSection && <SectionHeading title="كتب القسم" />}
            <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
              <p className="text-muted">{subcategories.length > 0 && <span className="font-display font-bold text-brand-900">كل الكتب · </span>}{formatNumber(total)} كتاب</p>
              <SortTabs current={sort} options={SORTS} makeHref={(s) => href({ sort: s, page: 1 })} />
            </div>
            {books.length ? <BookGrid books={books} priorityCount={6} /> : <EmptyState title="لا توجد كتب في هذا التصنيف بعد" />}
            <Pagination page={page} total={total} pageSize={PAGE_SIZE} makeHref={(p) => href({ page: p })} />
          </>
        )}
      </div>
    </>
  );
}
