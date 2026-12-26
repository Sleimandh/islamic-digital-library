import Link from "next/link";
import { notFound } from "next/navigation";
import { BookForm } from "@/components/admin/BookForm";
import { requireAdminPage } from "@/lib/auth";
import { BOOK_DETAIL_SELECT, mapBook } from "@/lib/queries";
import type { Category, Level } from "@/lib/types";
import { bookUrl } from "@/lib/urls";

export const metadata = { title: "تعديل كتاب" };

export default async function EditBook({ params, searchParams }: PageProps<"/admin/books/[id]">) {
  const { id } = await params;
  const created = (await searchParams).created;
  const { db } = await requireAdminPage();
  const [bookRes, cats, authors, levelsRes] = await Promise.all([
    db.from("books").select(BOOK_DETAIL_SELECT).eq("id", id).maybeSingle(),
    db.from("categories").select("*").order("sort_order"),
    db.from("authors").select("id, name").order("name").limit(5000),
    db.from("section_book_levels").select("category_id, level").eq("book_id", id),
  ]);
  if (!bookRes.data) notFound();
  const book = mapBook(bookRes.data as unknown as Parameters<typeof mapBook>[0]);
  const levels = Object.fromEntries(((levelsRes.data as { category_id: number; level: Level }[]) || []).map((l) => [l.category_id, l.level]));
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-3xl font-bold text-brand-900">تعديل: {book.title}</h1>
        {book.is_published && <Link href={bookUrl(book.slug)} target="_blank" className="rounded-lg border border-gold-300 bg-white px-4 py-2 text-sm hover:bg-brand-50">عرض صفحة الكتاب ↗</Link>}
      </div>
      {created && (
        <p className="rounded-xl border border-brand-100 bg-brand-50 p-4 text-sm text-brand-800">
          تمت إضافة الكتاب وإنشاء صفحته تلقائياً{book.is_published ? <>: <Link href={bookUrl(book.slug)} target="_blank" className="font-semibold underline">{bookUrl(book.slug)}</Link></> : " (مسودة غير منشورة)."}
        </p>
      )}
      <BookForm key={book.updated_at} book={book} categories={(cats.data as Category[]) || []} authors={authors.data || []} levels={levels} />
    </div>
  );
}
