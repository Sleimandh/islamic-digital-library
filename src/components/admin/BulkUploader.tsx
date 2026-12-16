"use client";

import Link from "next/link";
import { useState } from "react";
import { createBookFromUpload } from "@/app/admin/(dashboard)/actions";
import { Field, Progress, inputCls } from "@/components/admin/fields";
import { guessPdfPages, uploadToR2 } from "@/components/admin/upload";
import { formatFileSize } from "@/lib/arabic";
import { categoryTree } from "@/lib/category-tree";
import type { Category } from "@/lib/types";

type Item = { file: File; title: string; status: "pending" | "uploading" | "done" | "error"; pct: number; error?: string; id?: string };
const CONCURRENCY = 3;

export function BulkUploader({ categories, authors }: { categories: Category[]; authors: { id: string; name: string }[] }) {
  const [items, setItems] = useState<Item[]>([]);
  const [authorId, setAuthorId] = useState("");
  const [cats, setCats] = useState<number[]>([]);
  const [publish, setPublish] = useState(false);
  const [running, setRunning] = useState(false);

  const update = (i: number, patch: Partial<Item>) => setItems((list) => list.map((it, j) => (j === i ? { ...it, ...patch } : it)));

  function addFiles(files: FileList | null) {
    if (!files) return;
    const pdfs = [...files].filter((f) => f.type === "application/pdf" || f.name.toLowerCase().endsWith(".pdf"));
    setItems((list) => [
      ...list,
      ...pdfs.map((file) => ({ file, title: file.name.replace(/\.pdf$/i, "").replace(/[_-]+/g, " ").trim(), status: "pending" as const, pct: 0 })),
    ]);
  }

  async function processOne(i: number, item: Item) {
    update(i, { status: "uploading", pct: 0, error: undefined });
    try {
      const file = item.file.type ? item.file : new File([item.file], item.file.name, { type: "application/pdf" });
      const [key, pages] = await Promise.all([
        uploadToR2(file, "pdf", (pct) => update(i, { pct })),
        guessPdfPages(file),
      ]);
      const r = await createBookFromUpload({
        title: item.title || file.name, file_key: key, file_size: file.size, file_name: file.name, pages,
        author_id: authorId || null, category_ids: cats, is_published: publish,
      });
      if (!r.ok) throw new Error(r.error);
      update(i, { status: "done", pct: 100, id: r.id });
    } catch (e) {
      update(i, { status: "error", error: e instanceof Error ? e.message : "خطأ" });
    }
  }

  async function start() {
    setRunning(true);
    const queue = items.map((it, i) => ({ it, i })).filter(({ it }) => it.status === "pending" || it.status === "error");
    const workers = Array.from({ length: CONCURRENCY }, async () => {
      while (queue.length) {
        const next = queue.shift()!;
        await processOne(next.i, next.it);
      }
    });
    await Promise.all(workers);
    setRunning(false);
  }

  const done = items.filter((i) => i.status === "done").length;

  const tree = categoryTree(categories);
  const catBox = (c: Category) => (
    <label key={c.id} className="flex items-center gap-2 rounded-md border border-gold-100 bg-white px-2 py-1.5 text-xs has-[:checked]:border-brand-600 has-[:checked]:bg-brand-50">
      <input type="checkbox" checked={cats.includes(c.id)} onChange={(e) => setCats((s) => (e.target.checked ? [...s, c.id] : s.filter((x) => x !== c.id)))} className="accent-brand-700" />
      {c.name}
    </label>
  );

  return (
    <div className="space-y-6">
      <div className="grid gap-5 rounded-2xl border border-gold-200 bg-white p-5 lg:grid-cols-2">
        <div className="space-y-4">
          <Field label="المؤلف (يُطبَّق على كل الملفات، اختياري)">
            <select value={authorId} onChange={(e) => setAuthorId(e.target.value)} className={inputCls}>
              <option value="">— بدون —</option>
              {authors.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
            </select>
          </Field>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={publish} onChange={(e) => setPublish(e.target.checked)} className="accent-brand-700" />
            نشر الكتب مباشرة (وإلا تُحفظ كمسودات لمراجعتها وإضافة الوصف والغلاف)
          </label>
        </div>
        <div>
          <span className="mb-2 block text-sm font-medium">التصنيفات (تُطبَّق على كل الملفات)</span>
          <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
            {tree.map((c) => catBox(c))}
          </div>
          {tree.filter((c) => c.children.length).map((parent) => (
            <fieldset key={parent.id} className="mt-2 rounded-lg border border-gold-200 bg-gold-100/30 p-2">
              <legend className="px-1 text-xs font-semibold text-brand-900">أقسام «{parent.name}»</legend>
              <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">{parent.children.map((c) => catBox(c))}</div>
            </fieldset>
          ))}
        </div>
      </div>

      <label
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => { e.preventDefault(); addFiles(e.dataTransfer.files); }}
        className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-gold-400 bg-white px-6 py-12 text-center hover:bg-gold-100/40"
      >
        <span className="font-display text-xl font-bold text-brand-900">اسحب ملفات PDF هنا أو اضغط للاختيار</span>
        <span className="mt-2 text-sm text-muted">يمكن اختيار عشرات الملفات دفعة واحدة. يُستخدم اسم الملف كعنوان مبدئي.</span>
        <input type="file" multiple accept="application/pdf" className="hidden" onChange={(e) => addFiles(e.target.files)} />
      </label>

      {items.length > 0 && (
        <div className="rounded-2xl border border-gold-200 bg-white">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gold-100 p-4">
            <p className="text-sm">{items.length} ملف · تم {done}</p>
            <div className="flex gap-2">
              <button type="button" disabled={running} onClick={() => setItems((l) => l.filter((i) => i.status !== "done"))} className="rounded-lg border border-gold-300 px-3 py-2 text-sm disabled:opacity-50">إزالة المكتمل</button>
              <button type="button" disabled={running || !items.some((i) => i.status === "pending" || i.status === "error")} onClick={start}
                className="rounded-lg bg-brand-800 px-5 py-2 text-sm font-semibold text-white disabled:opacity-50">
                {running ? "جارٍ الرفع…" : "بدء الرفع"}
              </button>
            </div>
          </div>
          <ul className="divide-y divide-gold-100">
            {items.map((it, i) => (
              <li key={i} className="grid items-center gap-3 p-3 sm:grid-cols-[1fr_200px_auto]">
                <input value={it.title} disabled={it.status === "uploading" || it.status === "done"} onChange={(e) => update(i, { title: e.target.value })} className={inputCls} />
                <div className="space-y-1 text-xs text-muted">
                  <p className="truncate">{it.file.name} · {formatFileSize(it.file.size)}</p>
                  {it.status === "uploading" && <Progress value={it.pct} />}
                  {it.status === "error" && <p className="text-red-600">{it.error}</p>}
                </div>
                <div className="text-sm">
                  {it.status === "done" && it.id ? <Link href={`/admin/books/${it.id}`} target="_blank" className="font-semibold text-brand-700 underline">✓ تعديل</Link>
                    : it.status === "pending" ? <button type="button" onClick={() => setItems((l) => l.filter((_, j) => j !== i))} className="text-muted hover:text-red-600">إزالة</button>
                    : it.status === "uploading" ? `${it.pct}%` : null}
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
