"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { saveVideo } from "@/app/admin/(dashboard)/actions";
import { Field, inputCls } from "@/components/admin/fields";
import { LEVELS } from "@/lib/learning";
import type { Video } from "@/lib/types";
import { youTubeWatchUrl } from "@/lib/youtube";

export function VideoForm({ video, sections, books, defaultSection }: {
  video?: Video;
  sections: { id: number; name: string }[];
  books: { id: string; title: string }[];
  defaultSection?: number;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    setBusy(true);
    setMsg(null);
    try {
      const r = await saveVideo(new FormData(form));
      if (!r.ok) throw new Error(r.error);
      if (video) router.push("/admin/videos");
      else {
        // يبقى القسم والكتاب والشيخ لتسهيل إضافة عدة شروح متتالية
        for (const name of ["url", "title"]) (form.elements.namedItem(name) as HTMLInputElement).value = "";
        setMsg({ ok: true, text: "تمت إضافة الشرح." });
      }
      router.refresh();
    } catch (err) {
      setMsg({ ok: false, text: err instanceof Error ? err.message : "حدث خطأ غير متوقع" });
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="grid gap-4 rounded-2xl border border-gold-200 bg-white p-5 sm:grid-cols-2 sm:p-6">
      <input type="hidden" name="id" value={video?.id || ""} />
      <Field label="رابط يوتيوب *" hint="رابط مقطع أو قائمة تشغيل كاملة" className="sm:col-span-2">
        <input name="url" required dir="ltr" inputMode="url" placeholder="https://www.youtube.com/watch?v=…" defaultValue={video ? youTubeWatchUrl(video) : ""} className={inputCls} />
      </Field>
      <Field label="عنوان الشرح *"><input name="title" required maxLength={300} defaultValue={video?.title} className={inputCls} /></Field>
      <Field label="الشيخ الشارح"><input name="scholar" maxLength={200} defaultValue={video?.scholar || ""} className={inputCls} /></Field>
      <Field label="القسم" hint="اختر قسماً أو كتاباً أو كليهما">
        <select name="category_id" defaultValue={video ? video.category_id ?? "" : defaultSection ?? ""} className={inputCls}>
          <option value="">— بدون قسم —</option>
          {sections.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
      </Field>
      <Field label="الكتاب المشروح" hint="يظهر الشرح في صفحة الكتاب أيضاً">
        <select name="book_id" defaultValue={video?.book_id || ""} className={inputCls}>
          <option value="">— بدون كتاب —</option>
          {books.map((b) => <option key={b.id} value={b.id}>{b.title}</option>)}
        </select>
      </Field>
      <Field label="المستوى" hint="إن تُرك تلقائياً ظهر الشرح في مستوى كتابه داخل القسم">
        <select name="level" defaultValue={video?.level ?? ""} className={inputCls}>
          <option value="">تلقائي (مستوى الكتاب)</option>
          {LEVELS.map((l) => <option key={l.level} value={l.level}>{l.name} ({l.label})</option>)}
        </select>
      </Field>
      <Field label="الترتيب" hint="الأصغر يظهر أولاً"><input name="sort_order" type="number" defaultValue={video?.sort_order ?? 0} className={inputCls} /></Field>
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="is_published" defaultChecked={video?.is_published ?? true} className="accent-brand-700" /> منشور (ظاهر للزوار)</label>
      <div className="flex flex-wrap items-center gap-3 sm:col-span-2">
        <button disabled={busy} className="rounded-xl bg-brand-800 px-6 py-3 font-semibold text-white hover:bg-brand-700 disabled:opacity-60">{busy ? "جارٍ الحفظ…" : video ? "حفظ التعديلات" : "إضافة الشرح"}</button>
        {msg && <p role="status" className={`rounded-lg p-3 text-sm ${msg.ok ? "bg-brand-50 text-brand-800" : "bg-red-50 text-red-700"}`}>{msg.text}</p>}
      </div>
    </form>
  );
}
