"use client";
/* eslint-disable @next/next/no-img-element */

import { useRouter } from "next/navigation";
import { useState } from "react";
import { quickAddAuthor, saveBook } from "@/app/admin/(dashboard)/actions";
import { Field, Progress, inputCls } from "@/components/admin/fields";
import { guessPdfPages, uploadToR2 } from "@/components/admin/upload";
import { formatFileSize, formatNumber, volumesLabel } from "@/lib/arabic";
import { LEARNING_SLUG, categoryTree } from "@/lib/category-tree";
import { LEVELS } from "@/lib/learning";
import type { Book, Category, Level } from "@/lib/types";
import { coverUrl } from "@/lib/urls";

type AuthorOpt = { id: string; name: string };

/** صف مجلد في النموذج: إما ملف محفوظ (file_key) أو ملف جديد سيُرفع (file). */
type VolRow = {
  uid: string;
  title: string;
  file_key: string | null;
  file_size: number | null;
  file_name: string | null;
  pages: number | null;
  file: File | null;
};

const newUid = () => Math.random().toString(36).slice(2);
const byName = (a: File, b: File) => a.name.localeCompare(b.name, "ar", { numeric: true });

/** levels: مستوى الكتاب في كل قسم من أقسام طلب العلم (رقم القسم ← المستوى). */
export function BookForm({ book, categories, authors: initialAuthors, levels = {} }: { book?: Book; categories: Category[]; authors: AuthorOpt[]; levels?: Record<number, Level> }) {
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
  const [multi, setMulti] = useState(Boolean(book?.volumes.length));
  const [vols, setVols] = useState<VolRow[]>(() =>
    (book?.volumes || []).map((v) => ({ uid: v.id, title: v.title || "", file_key: v.file_key, file_size: v.file_size, file_name: v.file_name, pages: v.pages, file: null })),
  );

  function toggleMulti(on: boolean) {
    setMulti(on);
    // تحويل كتاب بملف واحد إلى مجلدات: يصبح ملفه الحالي المجلد الأول
    if (on && !vols.length && book?.file_key) {
      setVols([{ uid: newUid(), title: "", file_key: book.file_key, file_size: book.file_size, file_name: book.file_name, pages: book.pages, file: null }]);
    }
  }

  async function addVolumeFiles(list: FileList | null) {
    const files = [...(list || [])].filter((f) => f.type === "application/pdf" || /\.pdf$/i.test(f.name)).sort(byName);
    if (!files.length) return;
    const rows: VolRow[] = files.map((f) => ({ uid: newUid(), title: "", file_key: null, file_size: f.size, file_name: f.name, pages: null, file: f }));
    setVols((v) => [...v, ...rows]);
    if (!title) setTitle(files[0].name.replace(/\.pdf$/i, "").replace(/[_-]+/g, " ").replace(/\s*\d+\s*$/, "").trim());
    for (const r of rows) {
      const n = await guessPdfPages(r.file!);
      if (n) setVols((v) => v.map((x) => (x.uid === r.uid ? { ...x, pages: n } : x)));
    }
  }

  async function replaceVolumeFile(uid: string, f: File | null) {
    if (!f) return;
    setVols((v) => v.map((x) => (x.uid === uid ? { ...x, file: f, file_key: null, file_size: f.size, file_name: f.name, pages: null } : x)));
    const n = await guessPdfPages(f);
    if (n) setVols((v) => v.map((x) => (x.uid === uid ? { ...x, pages: n } : x)));
  }

  const updateVol = (uid: string, patch: Partial<VolRow>) => setVols((v) => v.map((x) => (x.uid === uid ? { ...x, ...patch } : x)));
  const removeVol = (uid: string) => setVols((v) => v.filter((x) => x.uid !== uid));
  function moveVol(i: number, d: -1 | 1) {
    setVols((v) => {
      const j = i + d;
      if (j < 0 || j >= v.length) return v;
      const next = [...v];
      [next[i], next[j]] = [next[j], next[i]];
      return next;
    });
  }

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
    if (multi && !vols.length) return setError("أضف ملف PDF لمجلد واحد على الأقل.");
    if (!multi && !book?.file_key && !pdf) return setError("يرجى اختيار ملف PDF للكتاب.");
    setBusy(true);
    try {
      if (multi) {
        const out = [];
        for (let i = 0; i < vols.length; i++) {
          const v = vols[i];
          let key = v.file_key;
          if (v.file) {
            const label = `رفع المجلد ${formatNumber(i + 1)} من ${formatNumber(vols.length)}`;
            setProgress({ label, pct: 0 });
            key = await uploadToR2(v.file, "pdf", (pct) => setProgress({ label, pct }));
            // لا يُعاد رفع الملف إن فشل حفظ لاحق وأعاد المشرف المحاولة
            updateVol(v.uid, { file: null, file_key: key });
          }
          out.push({ title: v.title.trim(), file_key: key, file_size: v.file_size, file_name: v.file_name, pages: v.pages });
        }
        fd.set("volumes_mode", "on");
        fd.set("volumes", JSON.stringify(out));
        const total = vols.reduce((t, v) => t + (v.pages || 0), 0);
        if (!fd.get("pages") && total) fd.set("pages", String(total));
      } else if (pdf) {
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
              {parent.slug === LEARNING_SLUG && <p className="mb-2 px-1 text-xs text-muted">بعد اختيار القسم حدّد المستوى ليظهر الكتاب في صفحة ذلك المستوى.</p>}
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {parent.children.map((c) => (
                  <div key={c.id} className="group rounded-lg border border-gold-100 bg-white text-sm has-[input:checked]:border-brand-600 has-[input:checked]:bg-brand-50">
                    <label className="flex cursor-pointer items-center gap-2 px-3 py-2">
                      <input type="checkbox" name="categories" value={c.id} defaultChecked={bookCats.has(c.id) || c.id in levels} className="accent-brand-700" />
                      {c.name}
                    </label>
                    {parent.slug === LEARNING_SLUG && (
                      <div className="hidden px-2 pb-2 group-has-[input:checked]:block">
                        <select name={`level_${c.id}`} defaultValue={levels[c.id] ?? ""} aria-label={`المستوى في ${c.name}`} className="w-full rounded-md border border-gold-400 bg-white px-2 py-1.5 text-sm">
                          <option value="">اختر المستوى…</option>
                          {LEVELS.map((l) => <option key={l.level} value={l.level}>{l.name} ({l.label})</option>)}
                        </select>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </fieldset>
          ))}
        </div>
        <Field label="وصف مختصر">
          <textarea name="description" rows={6} defaultValue={book?.description || ""} className={inputCls} />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="عدد الصفحات" hint={multi ? "يُحسب من مجموع صفحات المجلدات إن تُرك فارغاً" : "يُقدَّر تلقائياً من الملف إن أمكن"}>
            <input name="pages" type="number" min={1} value={pages} onChange={(e) => setPages(e.target.value)} className={inputCls} />
          </Field>
          <Field label="اللغة"><input name="language" defaultValue={book?.language || "العربية"} className={inputCls} /></Field>
          <Field label="الناشر / دار النشر"><input name="publisher" defaultValue={book?.publisher || ""} className={inputCls} /></Field>
          <Field label="الطبعة / التحقيق"><input name="edition" defaultValue={book?.edition || ""} className={inputCls} /></Field>
        </div>
      </div>

      <div className="space-y-5">
        <div className="space-y-3 rounded-2xl border border-gold-200 bg-white p-5">
          <div className="grid grid-cols-2 gap-1 rounded-xl bg-brand-50 p-1 text-sm font-semibold" role="radiogroup" aria-label="نوع الملف">
            {([[false, "ملف واحد"], [true, "عدة مجلدات"]] as const).map(([val, label]) => (
              <button key={label} type="button" role="radio" aria-checked={multi === val} onClick={() => toggleMulti(val)}
                className={`rounded-lg px-3 py-2 transition ${multi === val ? "bg-white text-brand-900 shadow-sm" : "text-brand-700 hover:text-brand-900"}`}>
                {label}
              </button>
            ))}
          </div>
          {multi ? (
            <>
              <p className="text-sm font-semibold">مجلدات الكتاب (PDF) *</p>
              <p className="text-xs text-muted">لكتاب كبير مقسّم إلى عدة ملفات. يُرقَّم كل مجلد حسب ترتيبه هنا، ويمكن اختيار عدة ملفات دفعة واحدة.</p>
              {vols.length > 0 && (
                <ol className="space-y-2">
                  {vols.map((v, i) => (
                    <li key={v.uid} className="space-y-2 rounded-xl border border-gold-200 bg-paper p-3">
                      <div className="flex items-center gap-2">
                        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-brand-800 text-xs font-bold text-white">{formatNumber(i + 1)}</span>
                        <input value={v.title} onChange={(e) => updateVol(v.uid, { title: e.target.value })} placeholder={`المجلد ${formatNumber(i + 1)} (عنوان اختياري)`}
                          aria-label={`عنوان المجلد ${i + 1}`} className={`${inputCls} py-1.5`} />
                      </div>
                      <p className="truncate text-xs text-muted" title={v.file_name || ""}>
                        {v.file ? "جديد: " : ""}{v.file_name || "book.pdf"}{v.file_size ? ` · ${formatFileSize(v.file_size)}` : ""}{v.pages ? ` · ${formatNumber(v.pages)} صفحة` : ""}
                      </p>
                      <div className="flex flex-wrap items-center gap-1.5 text-xs">
                        <button type="button" onClick={() => moveVol(i, -1)} disabled={i === 0} aria-label="نقل لأعلى" className="rounded-md border border-gold-200 bg-white px-2 py-1 hover:bg-brand-50 disabled:opacity-40">↑</button>
                        <button type="button" onClick={() => moveVol(i, 1)} disabled={i === vols.length - 1} aria-label="نقل لأسفل" className="rounded-md border border-gold-200 bg-white px-2 py-1 hover:bg-brand-50 disabled:opacity-40">↓</button>
                        <label className="cursor-pointer rounded-md border border-gold-200 bg-white px-2 py-1 hover:bg-brand-50">
                          استبدال الملف
                          <input type="file" accept="application/pdf" className="sr-only" onChange={(e) => replaceVolumeFile(v.uid, e.target.files?.[0] || null)} />
                        </label>
                        <button type="button" onClick={() => removeVol(v.uid)} className="mr-auto rounded-md px-2 py-1 text-red-700 hover:bg-red-50">حذف</button>
                      </div>
                    </li>
                  ))}
                </ol>
              )}
              <label className="flex cursor-pointer items-center justify-center rounded-lg border-2 border-dashed border-gold-400 px-3 py-3 text-sm font-semibold text-brand-800 hover:bg-brand-50">
                + إضافة {vols.length ? "مجلدات أخرى" : "ملفات المجلدات"}
                <input type="file" accept="application/pdf" multiple className="sr-only" onChange={(e) => { addVolumeFiles(e.target.files); e.target.value = ""; }} />
              </label>
              {vols.length > 0 && <p className="text-xs text-muted">المجموع: {volumesLabel(vols.length)}</p>}
            </>
          ) : (
          <>
          <p className="text-sm font-semibold">ملف الكتاب (PDF) {book?.file_key ? "" : "*"}</p>
          {book?.file_key && !pdf && (
            <p className="rounded-lg bg-brand-50 p-2 text-xs text-brand-800">الملف الحالي: {book.file_name || "book.pdf"} ({formatFileSize(book.file_size)})</p>
          )}
          <input type="file" accept="application/pdf" onChange={(e) => onPdf(e.target.files?.[0] || null)}
            className="block w-full text-sm file:ml-3 file:rounded-lg file:border-0 file:bg-brand-800 file:px-4 file:py-2 file:text-white" />
          {pdf && <p className="text-xs text-muted">{pdf.name} · {formatFileSize(pdf.size)}</p>}
          {book?.volumes.length ? <p className="text-xs text-gold-700">عند الحفظ بملف واحد تُحذف مجلدات الكتاب الحالية ({volumesLabel(book.volumes.length)}).</p> : null}
          </>
          )}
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
