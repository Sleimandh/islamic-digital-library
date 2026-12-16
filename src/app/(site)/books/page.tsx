import type { Metadata } from "next";
import { BookGrid } from "@/components/BookCard";
import { EmptyState, PageHeader, Pagination, SortTabs } from "@/components/ui";
import { formatNumber } from "@/lib/arabic";
import { SITE_NAME } from "@/lib/env";
import { buildHref, pageNum, str } from "@/lib/params";
import { PAGE_SIZE, searchBooks } from "@/lib/queries";
import type { BookSort } from "@/lib/types";

export const metadata: Metadata = {
  title: "جميع الكتب",
  description: `تصفح جميع كتب ${SITE_NAME}: الأحدث إضافة والأكثر تحميلاً.`,
  alternates: { canonical: "/books" },
};

const SORTS = [
  { value: "newest", label: "أحدث الكتب" },
  { value: "downloads", label: "الأكثر تحميلاً" },
  { value: "title", label: "أبجدياً" },
];

export default async function BooksPage({ searchParams }: PageProps<"/books">) {
  const sp = await searchParams;
  const sort = (SORTS.some((s) => s.value === str(sp, "sort")) ? str(sp, "sort") : "newest") as BookSort;
  const page = pageNum(sp);
  const { books, total } = await searchBooks({ sort, page });
  const title = SORTS.find((s) => s.value === sort)!.label;
  return (
    <>
      <PageHeader title={sort === "title" ? "جميع الكتب" : title} subtitle={`${formatNumber(total)} كتاب في المكتبة`} breadcrumbs={[{ href: "/books", label: "الكتب" }]} />
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
        <div className="mb-8"><SortTabs current={sort} options={SORTS} makeHref={(s) => buildHref("/books", { sort: s })} /></div>
        {books.length ? <BookGrid books={books} priorityCount={6} /> : <EmptyState title="لا توجد كتب بعد" />}
        <Pagination page={page} total={total} pageSize={PAGE_SIZE} makeHref={(p) => buildHref("/books", { sort, page: p })} />
      </div>
    </>
  );
}
