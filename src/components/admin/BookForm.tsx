"use client";
/* eslint-disable @next/next/no-img-element */

import { useRouter } from "next/navigation";
import { useState } from "react";
import { quickAddAuthor, saveBook } from "@/app/admin/(dashboard)/actions";
import { Field, Progress, inputCls } from "@/components/admin/fields";
import { guessPdfPages, uploadToR2 } from "@/components/admin/upload";
import { formatFileSize } from "@/lib/arabic";
import { categoryTree } from "@/lib/category-tree";
import type { Book, Category } from "@/lib/types";
import { coverUrl } from "@/lib/urls";

type AuthorOpt = { id: string; name: string };

export function BookForm({ book, categories, authors: initialAuthors }: { book?: Book; categories: Category[]; authors: AuthorOpt[] }) {
  const router = useRouter();
  const [authors, setAuthors] = useState(initialAuthors);
  const [authorId, setAuthorId] = useState(book?.author_id || "");
  const [pdf, setPdf] = useState<File | null>(null);
  const [cover, setCover] = useState<File | null>(null);
  const [coverPreview, setCoverPreview] = useState<string | null>(coverUrl(book?.cover_key));
  const [removeCover, setRemoveCover] = useState(false);
  const [pages, setPages] = useState(book?.pages ? String(book.pages) : "");
  const [title, setTitle] = useState(book?.title || "");
  const [progress, setProgress] = useState<{ label: string; pct: number } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function onPdf(f: File | null) {
    setPdf(f);
    if (!f) return;
    if (!title) setTitle(f.name.replace(/\.pdf$/i, "").replace(/[_-]+/g, " ").trim());
    if (!pages) {
      const n = await guessPdfPages(f);
      if (n) setPages(String(n));
    }
  }

  function onCover(f: File | null) {
    setCover(f);
    setRemoveCover(false);
    if (f) setCoverPreview(URL.createObjectURL(f));
  }

  async function addAuthor() {
    const name = prompt("اسم المؤلف الجديد:")?.trim();
    if (!name) return;
    const r = await quickAddAuthor(name);
    if (!r.ok || !r.id) return alert(r.error || "تعذّرت الإضافة");
    setAuthors((a) => [...a, { id: r.id!, name }].sort((x, y) => x.name.localeCompare(y.name, "ar")));
    setAuthorId(r.id);
  }

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setSaved(null);
    const fd = new FormData(e.currentTarget);
    if (!book?.file_key && !pdf) return setError("يرجى اختيار ملف PDF للكتاب.");
    setBusy(true);
    try {
      if (pdf) {
        setProgress({ label: "رفع ملف PDF", pct: 0 });
        const key = await uploadToR2(pdf, "pdf", (pct) => setProgress({ label: "رفع ملف PDF", pct }));
        fd.set("file_key", key);
        fd.set("file_size", String(pdf.size));
        fd.set("file_name", pdf.name);
      }
      if (cover) {
        setProgress({ label: "رفع صورة الغلاف", pct: 0 });
        const key = await uploadToR2(cover, "cover", (pct) => setProgress({ label: "رفع صورة الغلاف", pct }));
        fd.set("cover_key", key);
      } else if (removeCover) {
        fd.set("cover_key", "");
      }
      setProgress({ label: "حفظ البيانات", pct: 100 });
      const r = await saveBook(fd);
      if (!r.ok) throw new Error(r.error);
      if (book) {
        setSaved("تم حفظ التعديلات.");
        setPdf(null);
        setCover(null);
        router.refresh();
      } else {
        router.push(`/admin/books/${r.id}?created=1`);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "حدث خطأ غير متوقع");
    } finally {
      setBusy(false);
      setProgress(null);
    }
  }

  const bookCats = new Set(book?.categories.map((c) => c.id));
  const tree = categoryTree(categories);

  return (
    <form onSubmit={onSubmit} className="grid gap-6 xl:grid-cols-[1fr_320px]">
      <input type="hidden" name="id" value={book?.id || ""} />
      <input type="hidden" name="file_key" value={book?.file_key || ""} />
      <input type="hidden" name="file_size" value={book?.file_size || ""} />
      <input type="hidden" name="file_name" value={book?.file_name || ""} />
      <input type="hidden" name="cover_key" value={removeCover ? "" : book?.cover_key || ""} />

      <div className="space-y-5 rounded-2xl border border-gold-200 bg-white p-5 sm:p-6">
        <Field label="عنوان الكتاب *">
          <input name="title" required value={title} onChange={(e) => setTitle(e.target.value)} className={`${inputCls} font-display text-lg`} />
        </Field>
        <Field label="العنوان الفرعي">
          <input name="subtitle" defaultValue={book?.subtitle || ""} className={inputCls} />
        </Field>
        <Field label="المؤلف">
          <div className="flex gap-2">
            <select name="author_id" value={authorId} onChange={(e) => setAuthorId(e.target.value)} className={inputCls}>
              <option value="">— بدون مؤلف —</option>
              {authors.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
            </select>
            <button type="button" onClick={addAuthor} className="shrink-0 rounded-lg border border-gold-300 px-3 text-sm hover:bg-brand-50">+ مؤلف جديد</button>
          </div>
        </Field>
        <div>
          <span className="mb-2 block text-sm font-medium">التصنيفات (يمكن اختيار أكثر من تصنيف)</span>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {tree.map((c) => (
              <label key={c.id} className="flex cursor-pointer items-center gap-2 rounded-lg border border-gold-100 px-3 py-2 text-sm has-[:checked]:border-brand-600 has-[:checked]:bg-brand-50">
                <input type="checkbox" name="categories" value={c.id} defaultChecked={bookCats.has(c.id)} className="accent-brand-700" />
                {c.name}
              </label>
            ))}
          </div>
          {tree.filter((c) => c.children.length).map((parent) => (
            <fieldset key={parent.id} className="mt-3 rounded-xl border border-gold-200 bg-gold-100/30 p-3">
              <legend className="px-2 text-sm font-semibold text-brand-900">أقسام «{parent.name}» (اختياري)</legend>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {parent.children.map((c) => (
                  <label key={c.id} className="flex cursor-pointer items-center gap-2 rounded-lg border border-gold-100 bg-white px-3 py-2 text-sm has-[:checked]:border-brand-600 has-[:checked]:bg-brand-50">
                    <input type="checkbox" name="categories" value={c.id} defaultChecked={bookCats.has(c.id)} className="accent-brand-700" />
                    {c.name}
                  </label>
                ))}
              </div>
            </fieldset>
          ))}
        </div>
        <Field label="وصف مختصر">
          <textarea name="description" rows={6} defaultValue={book?.description || ""} className={inputCls} />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="عدد الصفحات" hint="يُقدَّر تلقائياً من الملف إن أمكن">
            <input name="pages" type="number" min={1} value={pages} onChange={(e) => setPages(e.target.value)} className={inputCls} />
          </Field>
          <Field label="اللغة"><input name="language" defaultValue={book?.language || "العربية"} className={inputCls} /></Field>
          <Field label="الناشر / دار النشر"><input name="publisher" defaultValue={book?.publisher || ""} className={inputCls} /></Field>
          <Field label="الطبعة / التحقيق"><input name="edition" defaultValue={book?.edition || ""} className={inputCls} /></Field>
        </div>
      </div>

      <div className="space-y-5">
        <div className="space-y-3 rounded-2xl border border-gold-200 bg-white p-5">
          <p className="text-sm font-semibold">ملف الكتاب (PDF) {book?.file_key ? "" : "*"}</p>
          {book?.file_key && !pdf && (
            <p className="rounded-lg bg-brand-50 p-2 text-xs text-brand-800">الملف الحالي: {book.file_name || "book.pdf"} ({formatFileSize(book.file_size)})</p>
          )}
          <input type="file" accept="application/pdf" onChange={(e) => onPdf(e.target.files?.[0] || null)}
            className="block w-full text-sm file:ml-3 file:rounded-lg file:border-0 file:bg-brand-800 file:px-4 file:py-2 file:text-white" />
          {pdf && <p className="text-xs text-muted">{pdf.name} · {formatFileSize(pdf.size)}</p>}
        </div>

        <div className="space-y-3 rounded-2xl border border-gold-200 bg-white p-5">
          <p className="text-sm font-semibold">صورة الغلاف</p>
          {coverPreview && !removeCover && <img src={coverPreview} alt="" className="mx-auto aspect-[2/3] w-40 rounded-md object-cover shadow" />}
          <input type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => onCover(e.target.files?.[0] || null)}
            className="block w-full text-sm file:ml-3 file:rounded-lg file:border-0 file:bg-gold-500 file:px-4 file:py-2 file:text-brand-950" />
          {book?.cover_key && !cover && (
            <label className="flex items-center gap-2 text-xs text-muted">
              <input type="checkbox" checked={removeCover} onChange={(e) => setRemoveCover(e.target.checked)} /> إزالة الغلاف واستخدام غلاف مولَّد
            </label>
          )}
          <p className="text-xs text-muted">يفضّل مقاس ٢:٣ (مثلاً ٦٠٠×٩٠٠). بدون صورة يُولَّد غلاف أنيق تلقائياً.</p>
        </div>

        <div className="space-y-3 rounded-2xl border border-gold-200 bg-white p-5 text-sm">
          <label className="flex items-center gap-2"><input type="checkbox" name="is_published" defaultChecked={book ? book.is_published : true} className="accent-brand-700" /> منشور (ظاهر للزوار)</label>
          <label className="flex items-center gap-2"><input type="checkbox" name="is_featured" defaultChecked={book?.is_featured} className="accent-brand-700" /> كتاب مختار (يظهر في الرئيسية)</label>
        </div>

        {progress && (
          <div className="space-y-2 rounded-2xl border border-gold-200 bg-white p-4 text-sm">
            <p>{progress.label}… {progress.pct}%</p>
            <Progress value={progress.pct} />
          </div>
        )}
        {error && <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
        {saved && <p className="rounded-lg bg-brand-50 p-3 text-sm text-brand-800">{saved}</p>}
        <button disabled={busy} className="w-full rounded-xl bg-brand-800 py-3 font-semibold text-white hover:bg-brand-700 disabled:opacity-60">
          {busy ? "جارٍ الحفظ…" : book ? "حفظ التعديلات" : "إضافة الكتاب"}
        </button>
      </div>
    </form>
  );
}
