"use client";
/* eslint-disable @next/next/no-img-element */

import { useRouter } from "next/navigation";
import { useState } from "react";
import { deleteAuthor, saveAuthor } from "@/app/admin/(dashboard)/actions";
import { Field, inputCls } from "@/components/admin/fields";
import { uploadToR2 } from "@/components/admin/upload";
import type { Author } from "@/lib/types";
import { coverUrl } from "@/lib/urls";

export function AuthorForm({ author }: { author?: Author }) {
  const router = useRouter();
  const [photo, setPhoto] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(coverUrl(author?.photo_key));
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    const fd = new FormData(e.currentTarget);
    try {
      if (photo) fd.set("photo_key", await uploadToR2(photo, "author"));
      const r = await saveAuthor(fd);
      if (!r.ok) throw new Error(r.error);
      if (author) {
        setMsg({ ok: true, text: "تم الحفظ." });
        router.refresh();
      } else router.push(`/admin/authors/${r.id}`);
    } catch (err) {
      setMsg({ ok: false, text: err instanceof Error ? err.message : "خطأ" });
    } finally {
      setBusy(false);
    }
  }

  async function onDelete() {
    if (!author || !confirm(`حذف المؤلف «${author.name}»؟ ستبقى كتبه بدون مؤلف.`)) return;
    const r = await deleteAuthor(author.id);
    if (!r.ok) return alert(r.error);
    router.push("/admin/authors");
  }

  return (
    <form onSubmit={onSubmit} className="grid gap-6 lg:grid-cols-[1fr_280px]">
      <input type="hidden" name="id" value={author?.id || ""} />
      <input type="hidden" name="photo_key" value={author?.photo_key || ""} />
      <div className="space-y-4 rounded-2xl border border-gold-200 bg-white p-5 sm:p-6">
        <Field label="الاسم المشهور *" hint="مثل: ابن تيمية، النووي، ابن القيم"><input name="name" required defaultValue={author?.name} className={`${inputCls} font-display text-lg`} /></Field>
        <Field label="الاسم الكامل"><input name="full_name" defaultValue={author?.full_name || ""} className={inputCls} /></Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="سنة الولادة" hint="مثل: ٦٣١ هـ"><input name="birth_year" defaultValue={author?.birth_year || ""} className={inputCls} /></Field>
          <Field label="سنة الوفاة" hint="مثل: ٦٧٦ هـ"><input name="death_year" defaultValue={author?.death_year || ""} className={inputCls} /></Field>
        </div>
        <Field label="الترجمة / السيرة"><textarea name="bio" rows={12} defaultValue={author?.bio || ""} className={inputCls} /></Field>
      </div>
      <div className="space-y-4">
        <div className="space-y-3 rounded-2xl border border-gold-200 bg-white p-5">
          <p className="text-sm font-semibold">صورة (اختياري)</p>
          {preview && <img src={preview} alt="" className="mx-auto h-32 w-32 rounded-full object-cover" />}
          <input type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => { const f = e.target.files?.[0] || null; setPhoto(f); if (f) setPreview(URL.createObjectURL(f)); }}
            className="block w-full text-sm file:ml-3 file:rounded-lg file:border-0 file:bg-gold-500 file:px-3 file:py-2" />
        </div>
        <label className="flex items-center gap-2 rounded-2xl border border-gold-200 bg-white p-5 text-sm">
          <input type="checkbox" name="is_featured" defaultChecked={author?.is_featured} className="accent-brand-700" /> مؤلف مميز (يظهر في الرئيسية)
        </label>
        {msg && <p className={`rounded-lg p-3 text-sm ${msg.ok ? "bg-brand-50 text-brand-800" : "bg-red-50 text-red-700"}`}>{msg.text}</p>}
        <button disabled={busy} className="w-full rounded-xl bg-brand-800 py-3 font-semibold text-white hover:bg-brand-700 disabled:opacity-60">{busy ? "جارٍ الحفظ…" : "حفظ"}</button>
        {author && <button type="button" onClick={onDelete} className="w-full rounded-xl border border-red-200 py-2.5 text-sm text-red-700 hover:bg-red-50">حذف المؤلف</button>}
      </div>
    </form>
  );
}
