import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BookGrid } from "@/components/BookCard";
import { SearchBar } from "@/components/SearchBar";
import { EmptyState, PageHeader, Pagination, SortTabs } from "@/components/ui";
import { formatNumber } from "@/lib/arabic";
import { buildHref, pageNum, str } from "@/lib/params";
import { PAGE_SIZE, getCategories, getCategoryBySlug, searchBooks } from "@/lib/queries";
import type { BookSort } from "@/lib/types";


export async function generateMetadata({ params }: PageProps<"/categories/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const cat = await getCategoryBySlug(slug);
  if (!cat) return {};
  return {
    title: `كتب ${cat.name} PDF`,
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
  const { books, total } = await searchBooks({ category: cat.slug, sort, page });
  const href = (p: Record<string, string | number>) => buildHref(`/categories/${cat.slug}`, { sort, page, ...p });

  return (
    <>
      <PageHeader title={cat.name} subtitle={cat.description} breadcrumbs={[{ href: "/categories", label: "التصنيفات" }, { href: `/categories/${cat.slug}`, label: cat.name }]}>
        <div className="mt-8 max-w-2xl"><SearchBar size="md" category={cat.slug} /></div>
      </PageHeader>
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <p className="text-muted">{formatNumber(total)} كتاب</p>
          <SortTabs current={sort} options={SORTS} makeHref={(s) => href({ sort: s, page: 1 })} />
        </div>
        {books.length ? <BookGrid books={books} priorityCount={6} /> : <EmptyState title="لا توجد كتب في هذا التصنيف بعد" />}
        <Pagination page={page} total={total} pageSize={PAGE_SIZE} makeHref={(p) => href({ page: p })} />
      </div>
    </>
  );
}
