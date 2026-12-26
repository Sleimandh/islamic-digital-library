"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { saveVideo } from "@/app/admin/(dashboard)/actions";
import { Field, inputCls } from "@/components/admin/fields";
import { lessonsLabel } from "@/lib/arabic";
import { LEVELS } from "@/lib/learning";
import type { Video } from "@/lib/types";
import { parseYouTubeUrl, PLAYLIST_UNREADABLE, youTubeWatchUrl } from "@/lib/youtube";
import { readPlaylistIds } from "@/lib/youtube-player";

export function VideoForm({ video, sections, books, defaultSection }: {
  video?: Video;
  sections: { id: number; name: string }[];
  books: { id: string; title: string }[];
  defaultSection?: number;
}) {
  const router = useRouter();
  const [url, setUrl] = useState(video ? youTubeWatchUrl(video) : "");
  const [scope, setScope] = useState<"playlist" | "video">("playlist");
  const [kind, setKind] = useState<Video["kind"]>(video?.kind ?? "explanation");
  const audio = kind === "audio";
  const [busy, setBusy] = useState<string | null>(null);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const ref = parseYouTubeUrl(url);
  const wholePlaylist = Boolean(ref?.playlist_id) && !(ref?.youtube_id && scope === "video");

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const data = new FormData(form);
    setMsg(null);
    try {
      if (wholePlaylist) {
        setBusy("جارٍ قراءة دروس القائمة…");
        for (const id of await readPlaylistIds(ref!.playlist_id!)) data.append("lesson", id);
      }
      setBusy("جارٍ الحفظ…");
      const r = await saveVideo(data);
      if (!r.ok) throw new Error(r.error);
      if (wholePlaylist && !r.lessons) {
        if (!video) resetForNext(form);
        setMsg({ ok: false, text: `تم الحفظ، لكن ${PLAYLIST_UNREADABLE}${video ? "" : " استعمل زر «تحديث الدروس» في الجدول أدناه."}` });
      } else if (video) router.push("/admin/videos");
      else {
        resetForNext(form);
        setMsg({ ok: true, text: r.lessons ? `تمت إضافة السلسلة كاملة: ${lessonsLabel(r.lessons, audio)}.` : audio ? "تمت إضافة القراءة الصوتية." : "تمت إضافة الشرح." });
      }
      router.refresh();
    } catch (err) {
      setMsg({ ok: false, text: err instanceof Error ? err.message : "حدث خطأ غير متوقع" });
    } finally {
      setBusy(null);
    }
  }

  // يبقى القسم والكتاب والشيخ لتسهيل إضافة عدة شروح متتالية
  function resetForNext(form: HTMLFormElement) {
    (form.elements.namedItem("title") as HTMLInputElement).value = "";
    setUrl("");
    setScope("playlist");
  }

  return (
    <form onSubmit={onSubmit} className="grid gap-4 rounded-2xl border border-gold-200 bg-white p-5 sm:grid-cols-2 sm:p-6">
      <input type="hidden" name="id" value={video?.id || ""} />
      <fieldset className="sm:col-span-2">
        <legend className="mb-1 text-sm font-medium">ماذا تضيف؟</legend>
        <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm">
          <label className="flex items-center gap-2"><input type="radio" name="kind" value="explanation" checked={!audio} onChange={() => setKind("explanation")} className="accent-brand-700" /> شرح لأحد العلماء</label>
          <label className="flex items-center gap-2"><input type="radio" name="kind" value="audio" checked={audio} onChange={() => setKind("audio")} className="accent-brand-700" /> قراءة صوتية للكتاب (كتاب مسموع)</label>
        </div>
      </fieldset>
      <Field label="رابط يوتيوب *" hint="رابط مقطع واحد، أو رابط قائمة تشغيل لإضافة جميع دروسها دفعة واحدة" className="sm:col-span-2">
        <input name="url" required dir="ltr" inputMode="url" placeholder="https://www.youtube.com/watch?v=…" value={url} onChange={(e) => setUrl(e.target.value)} className={inputCls} />
      </Field>
      {ref?.playlist_id && ref.youtube_id ? (
        <fieldset className="rounded-xl border border-gold-200 bg-paper p-4 text-sm sm:col-span-2">
          <legend className="px-2 font-medium">هذا المقطع جزء من قائمة تشغيل. ماذا تريد أن تضيف؟</legend>
          <div className="flex flex-wrap gap-x-6 gap-y-2">
            <label className="flex items-center gap-2"><input type="radio" name="scope" value="playlist" checked={scope === "playlist"} onChange={() => setScope("playlist")} className="accent-brand-700" /> السلسلة كاملة بجميع مقاطعها</label>
            <label className="flex items-center gap-2"><input type="radio" name="scope" value="video" checked={scope === "video"} onChange={() => setScope("video")} className="accent-brand-700" /> هذا المقطع فقط</label>
          </div>
        </fieldset>
      ) : ref && (
        <p className="rounded-xl bg-brand-50 px-4 py-3 text-sm text-brand-800 sm:col-span-2">
          {ref.playlist_id ? "قائمة تشغيل: ستظهر جميع مقاطعها في الموقع." : "مقطع واحد. لإضافة سلسلة كاملة من عدة مقاطع، افتح قائمة التشغيل في يوتيوب وانسخ رابطها هي."}
        </p>
      )}
      <Field label={audio ? "العنوان" : "عنوان الشرح *"} hint={audio ? "إن تُرك فارغاً ظهر اسم الكتاب" : undefined}><input name="title" required={!audio} maxLength={300} defaultValue={video?.title} className={inputCls} /></Field>
      <Field label={audio ? "القارئ" : "الشيخ الشارح"}><input name="scholar" maxLength={200} defaultValue={video?.scholar || ""} className={inputCls} /></Field>
      {!audio && <Field label="القسم" hint="اختر قسماً أو كتاباً أو كليهما">
        <select name="category_id" defaultValue={video ? video.category_id ?? "" : defaultSection ?? ""} className={inputCls}>
          <option value="">— بدون قسم —</option>
          {sections.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
      </Field>}
      <Field label={audio ? "الكتاب المسموع *" : "الكتاب المشروح"} hint={audio ? "تظهر القراءة في صفحة الكتاب، وفي أقسام طلب العلم التي فيها الكتاب" : "يظهر الشرح في صفحة الكتاب أيضاً"}>
        <select name="book_id" required={audio} defaultValue={video?.book_id || ""} className={inputCls}>
          <option value="">{audio ? "— اختر الكتاب —" : "— بدون كتاب —"}</option>
          {books.map((b) => <option key={b.id} value={b.id}>{b.title}</option>)}
        </select>
      </Field>
      {!audio && <Field label="المستوى" hint="إن تُرك تلقائياً ظهر الشرح في مستوى كتابه داخل القسم">
        <select name="level" defaultValue={video?.level ?? ""} className={inputCls}>
          <option value="">تلقائي (مستوى الكتاب)</option>
          {LEVELS.map((l) => <option key={l.level} value={l.level}>{l.name} ({l.label})</option>)}
        </select>
      </Field>}
      <Field label="الترتيب" hint="الأصغر يظهر أولاً"><input name="sort_order" type="number" defaultValue={video?.sort_order ?? 0} className={inputCls} /></Field>
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="is_published" defaultChecked={video?.is_published ?? true} className="accent-brand-700" /> منشور (ظاهر للزوار)</label>
      <div className="flex flex-wrap items-center gap-3 sm:col-span-2">
        <button disabled={Boolean(busy)} className="rounded-xl bg-brand-800 px-6 py-3 font-semibold text-white hover:bg-brand-700 disabled:opacity-60">{busy ? busy : video ? "حفظ التعديلات" : audio ? "إضافة القراءة الصوتية" : "إضافة الشرح"}</button>
        {msg && <p role="status" className={`rounded-lg p-3 text-sm ${msg.ok ? "bg-brand-50 text-brand-800" : "bg-red-50 text-red-700"}`}>{msg.text}</p>}
      </div>
    </form>
  );
}
