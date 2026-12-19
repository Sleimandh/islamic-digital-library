import Link from "next/link";
import { BookRowActions } from "@/components/admin/BookRowActions";
import { Pagination } from "@/components/ui";
import { formatFileSize, formatNumber, normalizeArabic, volumesLabel } from "@/lib/arabic";
import { requireAdminPage } from "@/lib/auth";
import { flatCategoryTree } from "@/lib/category-tree";
import { buildHref, pageNum, str } from "@/lib/params";
import { mapBook } from "@/lib/queries";
import type { Book } from "@/lib/types";
import { bookUrl } from "@/lib/urls";

export const metadata = { title: "الكتب" };
const PER = 30;

export default async function AdminBooks({ searchParams }: PageProps<"/admin/books">) {
  const { db } = await requireAdminPage();
  const sp = await searchParams;
  const q = str(sp, "q").trim();
  const category = Number(str(sp, "category")) || 0;
  const author = str(sp, "author");
  const status = str(sp, "status");
  const sort = str(sp, "sort") || "newest";
  const page = pageNum(sp);

  const { data: allCats } = await db.from("categories").select("id, name, parent_id, sort_order");
  const catRows = (allCats as { id: number; name: string; parent_id: number | null; sort_order: number }[]) || [];
  // تصفية بتصنيف أب تشمل تصنيفاته الفرعية
  const categoryIds = category ? [category, ...catRows.filter((c) => c.parent_id === category).map((c) => c.id)] : [];

  const catJoin = category ? "book_categories!inner(category_id, category:categories(id, slug, name))" : "book_categories(category:categories(id, slug, name))";
  let query = db.from("books").select(
    `id, slug, title, subtitle, author_id, description, pages, language, publisher, edition, file_key, file_size, file_name, cover_key, is_featured, is_published, download_count, volume_count, created_at, updated_at, author:authors(id, slug, name), ${catJoin}`,
    { count: "exact" },
  );
  if (q) query = query.ilike("search_text", `%${normalizeArabic(q).replace(/[%_]/g, "")}%`);
  if (category) query = query.in("book_categories.category_id", categoryIds);
  if (author) query = query.eq("author_id", author);
  if (status === "draft") query = query.eq("is_published", false);
  if (status === "published") query = query.eq("is_published", true);
  if (status === "featured") query = query.eq("is_featured", true);
  if (status === "nofile") query = query.is("file_key", null).eq("volume_count", 0);
  if (sort === "downloads") query = query.order("download_count", { ascending: false });
  else if (sort === "title") query = query.order("title");
  query = query.order("created_at", { ascending: false }).range((page - 1) * PER, page * PER - 1);

  const [{ data, count, error }, authors] = await Promise.all([
    query,
    db.from("authors").select("id, name").order("name").limit(2000),
  ]);
  const books = ((data as unknown as Parameters<typeof mapBook>[0][]) || []).map(mapBook) as Book[];
  const sel = "h-10 rounded-lg border border-gold-200 bg-white px-3 text-sm";

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="font-display text-3xl font-bold text-brand-900">الكتب <span className="text-lg text-muted">({formatNumber(count ?? 0)})</span></h1>
        <div className="flex gap-2">
          <Link href="/admin/books/new" className="rounded-lg bg-brand-800 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700">+ إضافة كتاب</Link>
          <Link href="/admin/books/bulk" className="rounded-lg border border-gold-300 bg-white px-4 py-2 text-sm font-semibold hover:bg-brand-50">رفع جماعي</Link>
        </div>
      </div>

      <form className="flex flex-wrap gap-2 rounded-xl border border-gold-200 bg-white p-3">
        <input name="q" defaultValue={q} placeholder="بحث في العنوان أو المؤلف أو الوصف…" className={`${sel} min-w-60 flex-1`} />
        <select name="category" defaultValue={category || ""} className={sel}>
          <option value="">كل التصنيفات</option>
          {flatCategoryTree(catRows).map((c) => <option key={c.id} value={c.id}>{c.depth ? "\u00a0\u00a0— " : ""}{c.name}</option>)}
        </select>
        <select name="author" defaultValue={author} className={`${sel} max-w-52`}>
          <option value="">كل المؤلفين</option>
          {(authors.data || []).map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
        </select>
        <select name="status" defaultValue={status} className={sel}>
          <option value="">كل الحالات</option>
          <option value="published">منشور</option>
          <option value="draft">مسودة</option>
          <option value="featured">مختار</option>
          <option value="nofile">بدون ملف</option>
        </select>
        <select name="sort" defaultValue={sort} className={sel}>
          <option value="newest">الأحدث</option>
          <option value="downloads">الأكثر تحميلاً</option>
          <option value="title">أبجدياً</option>
        </select>
        <button className="h-10 rounded-lg bg-brand-800 px-5 text-sm font-semibold text-white">تصفية</button>
      </form>

      {error && <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error.message}</p>}

      <div className="overflow-x-auto rounded-xl border border-gold-200 bg-white">
        <table className="w-full min-w-[760px] text-sm">
          <thead className="bg-beige text-right text-xs text-muted">
            <tr>
              <th className="px-4 py-3 font-semibold">العنوان</th>
              <th className="px-4 py-3 font-semibold">المؤلف</th>
              <th className="px-4 py-3 font-semibold">التصنيفات</th>
              <th className="px-4 py-3 font-semibold">الملف</th>
              <th className="px-4 py-3 font-semibold">التحميلات</th>
              <th className="px-4 py-3 font-semibold">إجراءات</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gold-100">
            {books.map((b) => (
              <tr key={b.id} className="hover:bg-paper">
                <td className="max-w-72 px-4 py-3">
                  <Link href={`/admin/books/${b.id}`} className="font-semibold text-brand-900 hover:underline">{b.title}</Link>
                  {b.is_published && <Link href={bookUrl(b.slug)} target="_blank" className="mr-2 text-xs text-muted hover:underline">↗</Link>}
                </td>
                <td className="px-4 py-3 text-muted">{b.author?.name || "—"}</td>
                <td className="px-4 py-3 text-xs text-muted">{b.categories.map((c) => c.name).join("، ") || "—"}</td>
                <td className="px-4 py-3 text-xs">{b.volume_count ? <span className="text-brand-700">PDF · {volumesLabel(b.volume_count)}</span> : b.file_key ? <span className="text-brand-700">PDF {formatFileSize(b.file_size)}</span> : <span className="text-red-600">لا يوجد</span>}</td>
                <td className="px-4 py-3">{formatNumber(b.download_count)}</td>
                <td className="px-4 py-3"><BookRowActions id={b.id} title={b.title} featured={b.is_featured} published={b.is_published} /></td>
              </tr>
            ))}
            {books.length === 0 && <tr><td colSpan={6} className="px-4 py-10 text-center text-muted">لا توجد كتب مطابقة</td></tr>}
          </tbody>
        </table>
      </div>
      <Pagination page={page} total={count ?? 0} pageSize={PER} makeHref={(p) => buildHref("/admin/books", { q, category: category || "", author, status, sort, page: p })} />
    </div>
  );
}
