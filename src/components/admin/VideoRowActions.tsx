"use client";

import Link from "next/link";
import { useTransition } from "react";
import { deleteVideo, refreshPlaylist, setVideoPublished } from "@/app/admin/(dashboard)/actions";
import { PLAYLIST_UNREADABLE } from "@/lib/youtube";
import { readPlaylistIds } from "@/lib/youtube-player";

export function VideoRowActions({ id, title, published, playlistId }: { id: string; title: string; published: boolean; playlistId: string | null }) {
  const [pending, start] = useTransition();
  const run = (fn: () => Promise<{ ok: boolean; error?: string }>) => start(async () => {
    const r = await fn();
    if (!r.ok) alert(r.error);
  });
  const updateLessons = (list: string) => run(async () => {
    const ids = await readPlaylistIds(list);
    return ids.length ? refreshPlaylist(id, list, ids) : { ok: false, error: PLAYLIST_UNREADABLE };
  });
  return (
    <div className={`flex gap-3 text-xs ${pending ? "opacity-50" : ""}`}>
      <Link href={`/admin/videos?edit=${id}`} className="text-brand-700 hover:underline">تعديل</Link>
      {playlistId && <button type="button" disabled={pending} onClick={() => updateLessons(playlistId)} className="text-brand-700 hover:underline">{pending ? "لحظات…" : "تحديث الدروس"}</button>}
      <button type="button" disabled={pending} onClick={() => run(() => setVideoPublished(id, !published))} className="text-brand-700 hover:underline">{published ? "إخفاء" : "نشر"}</button>
      <button type="button" disabled={pending} onClick={() => confirm(`حذف الشرح «${title}»؟`) && run(() => deleteVideo(id))} className="text-red-600 hover:underline">حذف</button>
    </div>
  );
}
