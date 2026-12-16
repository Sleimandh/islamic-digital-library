import type { Metadata } from "next";
import { AuthorCard } from "@/components/AuthorCard";
import { BookGrid } from "@/components/BookCard";
import { EmptyState, Pagination } from "@/components/ui";
import { SearchIcon } from "@/components/icons";
import { formatNumber } from "@/lib/arabic";
import { buildHref, pageNum, str } from "@/lib/params";
import { flatCategoryTree } from "@/lib/category-tree";
import { PAGE_SIZE, getAuthorOptions, getAuthors, getCategories, searchBooks } from "@/lib/queries";
import type { BookSort } from "@/lib/types";

export async function generateMetadata({ searchParams }: PageProps<"/search">): Promise<Metadata> {
  const q = str(await searchParams, "q");
  return {
    title: q ? `نتائج البحث عن «${q}»` : "البحث في المكتبة",
    robots: { index: false, follow: true },
  };
}

const SORTS = [
  { value: "relevance", label: "الأكثر صلة" },
  { value: "newest", label: "الأحدث" },
  { value: "downloads", label: "الأكثر تحميلاً" },
  { value: "title", label: "أبجدياً" },
];

export default async function SearchPage({ searchParams }: PageProps<"/search">) {
  const sp = await searchParams;
  const q = str(sp, "q").trim();
  const category = str(sp, "category");
  const authorSlug = str(sp, "author");
  const sort = (SORTS.some((s) => s.value === str(sp, "sort")) ? str(sp, "sort") : q ? "relevance" : "newest") as BookSort;
  const page = pageNum(sp);

  const [categories, authorOptions] = await Promise.all([getCategories({ all: true }), getAuthorOptions()]);
  const author = authorOptions.find((a) => a.slug === authorSlug);
  const [{ books, total }, authorMatches] = await Promise.all([
    searchBooks({ q, category: category || null, authorId: author?.id || null, sort, page }),
    q && page === 1 ? getAuthors({ q, limit: 4 }) : Promise.resolve({ authors: [], total: 0 }),
  ]);

  const selectCls = "h-11 w-full rounded-lg border border-gold-200 bg-white px-3 text-sm focus:border-gold-500 focus:outline-none";

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <h1 className="mb-6 font-display text-3xl font-bold text-brand-900">البحث في المكتبة</h1>

      <form action="/search" method="get" className="mb-10 rounded-2xl border border-gold-200 bg-white p-4 shadow-sm sm:p-6">
        <div className="relative">
          <input name="q" type="search" defaultValue={q} placeholder="ابحث عن كتاب أو مؤلف…" autoFocus={!q}
            className="h-14 w-full rounded-xl border border-gold-300 bg-paper pr-5 pl-14 text-lg focus:border-gold-500 focus:outline-none focus:ring-4 focus:ring-gold-400/20" />
          <SearchIcon className="absolute left-5 top-1/2 -translate-y-1/2 text-muted" />
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-4">
          <label className="text-sm">
            <span className="mb-1 block text-muted">التصنيف</span>
            <select name="category" defaultValue={category} className={selectCls}>
              <option value="">كل التصنيفات</option>
              {flatCategoryTree(categories).map((c) => <option key={c.slug} value={c.slug}>{c.depth ? "\u00a0\u00a0— " : ""}{c.name}</option>)}
            </select>
          </label>
          <label className="text-sm">
            <span className="mb-1 block text-muted">المؤلف</span>
            <select name="author" defaultValue={authorSlug} className={selectCls}>
              <option value="">كل المؤلفين</option>
              {authorOptions.map((a) => <option key={a.id} value={a.slug}>{a.name}</option>)}
            </select>
          </label>
          <label className="text-sm">
            <span className="mb-1 block text-muted">الترتيب</span>
            <select name="sort" defaultValue={sort} className={selectCls}>
              {SORTS.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
            </select>
          </label>
          <div className="flex items-end">
            <button className="h-11 w-full rounded-lg bg-brand-800 font-semibold text-white hover:bg-brand-700">بحث</button>
          </div>
        </div>
        <p className="mt-3 text-xs text-muted">البحث يتجاهل التشكيل واختلاف الهمزات والتاء المربوطة والألف المقصورة، فاكتب كما تشاء.</p>
      </form>

      {authorMatches.authors.length > 0 && (
        <section className="mb-10">
          <h2 className="mb-4 font-display text-xl font-bold text-brand-900">مؤلفون مطابقون</h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {authorMatches.authors.map((a) => <AuthorCard key={a.id} author={a} />)}
          </div>
        </section>
      )}

      <p className="mb-6 text-muted">
        {q ? <>نتائج البحث عن «<strong className="text-ink">{q}</strong>»: </> : null}
        {formatNumber(total)} كتاب
      </p>
      {books.length ? (
        <BookGrid books={books} />
      ) : (
        <EmptyState title="لم نعثر على نتائج">جرّب كلمات أقل أو أعم، أو ألغِ بعض عوامل التصفية.</EmptyState>
      )}
      <Pagination page={page} total={total} pageSize={PAGE_SIZE}
        makeHref={(p) => buildHref("/search", { q, category, author: authorSlug, sort, page: p })} />
    </div>
  );
}
