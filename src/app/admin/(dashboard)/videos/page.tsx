import Link from "next/link";
import { VideoForm } from "@/components/admin/VideoForm";
import { VideoRowActions } from "@/components/admin/VideoRowActions";
import { formatNumber, lessonsLabel } from "@/lib/arabic";
import { requireAdminPage } from "@/lib/auth";
import { LEARNING_SLUG } from "@/lib/category-tree";
import { buildHref, str } from "@/lib/params";
import { VIDEO_SELECT } from "@/lib/queries";
import type { Video } from "@/lib/types";
import { bookUrl } from "@/lib/urls";
import { youTubeWatchUrl } from "@/lib/youtube";

export const metadata = { title: "الشروح المرئية" };

export default async function AdminVideos({ searchParams }: PageProps<"/admin/videos">) {
  const sp = await searchParams;
  const editId = str(sp, "edit");
  const section = Number(str(sp, "section")) || 0;
  const { db } = await requireAdminPage();

  let list = db.from("videos").select(VIDEO_SELECT).order("category_id").order("sort_order").order("created_at").limit(1000);
  if (section) list = list.eq("category_id", section);
  const [videosRes, sectionsRes, booksRes, editRes] = await Promise.all([
    list,
    db.from("categories").select("id, name, parent:parent_id!inner(slug)").eq("parent.slug", LEARNING_SLUG).order("sort_order"),
    db.from("books").select("id, title").order("title").limit(5000),
    editId ? db.from("videos").select(VIDEO_SELECT).eq("id", editId).maybeSingle() : Promise.resolve({ data: null }),
  ]);
  const videos = (videosRes.data as unknown as Video[]) || [];
  const sections = (sectionsRes.data as unknown as { id: number; name: string }[]) || [];
  const editing = (editRes.data as unknown as Video | null) || undefined;
  const sectionName = new Map(sections.map((c) => [c.id, c.name]));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl font-bold text-brand-900">الشروح المرئية <span className="text-lg text-muted">({formatNumber(videos.length)})</span></h1>
        <p className="mt-1 text-sm text-muted">أضف شروح العلماء من يوتيوب إلى أقسام «طلب العلم الشرعي» وإلى صفحات الكتب، أو أضف قراءة صوتية لكتاب ليستمع إليه الزوار.</p>
      </div>

      {editing && (
        <p className="flex flex-wrap items-center gap-3 font-semibold text-brand-900">تعديل: {editing.title} <Link href="/admin/videos" className="text-sm font-normal text-brand-700 hover:underline">إلغاء التعديل</Link></p>
      )}
      <VideoForm key={editing?.id ?? `new-${section}`} video={editing} sections={sections} books={booksRes.data || []} defaultSection={section || undefined} />

      <div className="flex flex-wrap gap-2">
        {[{ id: 0, name: "الكل" }, ...sections].map((c) => (
          <Link key={c.id} href={buildHref("/admin/videos", { section: c.id || undefined })}
            className={`rounded-full border px-4 py-1.5 text-sm font-medium ${c.id === section ? "border-brand-800 bg-brand-800 text-white" : "border-gold-200 bg-white hover:border-gold-400"}`}>
            {c.name}
          </Link>
        ))}
      </div>

      <div className="overflow-x-auto rounded-xl border border-gold-200 bg-white">
        <table className="w-full min-w-[720px] text-sm">
          <thead className="bg-beige text-right text-xs text-muted"><tr><th className="px-4 py-3">الشرح</th><th className="px-4 py-3">القسم</th><th className="px-4 py-3">المستوى</th><th className="px-4 py-3">الكتاب</th><th className="px-4 py-3">الحالة</th><th className="px-4 py-3"></th></tr></thead>
          <tbody className="divide-y divide-gold-100">
            {videos.map((v) => (
              <tr key={v.id} className="hover:bg-paper">
                <td className="px-4 py-3">
                  <a href={youTubeWatchUrl(v)} target="_blank" rel="noreferrer" className="font-semibold text-brand-900 hover:underline">{v.title} ↗</a>
                  {v.scholar && <p className="text-xs text-muted">{v.scholar}</p>}
                  {v.kind === "audio" && <p className="text-xs font-semibold text-gold-700">قراءة صوتية للكتاب</p>}
                  {v.playlist_id && (v.playlist_items?.length
                    ? <p className="text-xs text-brand-700">سلسلة: {lessonsLabel(v.playlist_items.length, v.kind === "audio")}</p>
                    : <p className="text-xs text-red-700">لم تُقرأ دروس القائمة بعد، اضغط «تحديث الدروس»</p>)}
                </td>
                <td className="px-4 py-3">{(v.category_id && sectionName.get(v.category_id)) || "—"}</td>
                <td className="px-4 py-3">{v.level ? formatNumber(v.level) : <span className="text-muted">تلقائي</span>}</td>
                <td className="px-4 py-3">{v.book ? <Link href={bookUrl(v.book.slug)} target="_blank" className="hover:underline">{v.book.title}</Link> : "—"}</td>
                <td className="px-4 py-3">{v.is_published ? "منشور" : <span className="text-muted">مخفي</span>}</td>
                <td className="px-4 py-3"><VideoRowActions id={v.id} title={v.title} published={v.is_published} playlistId={v.playlist_id} /></td>
              </tr>
            ))}
            {videos.length === 0 && <tr><td colSpan={6} className="px-4 py-10 text-center text-muted">لا توجد شروح هنا بعد</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
