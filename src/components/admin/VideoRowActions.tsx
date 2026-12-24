"use client";

import Link from "next/link";
import { useTransition } from "react";
import { deleteVideo, setVideoPublished } from "@/app/admin/(dashboard)/actions";

export function VideoRowActions({ id, title, published }: { id: string; title: string; published: boolean }) {
  const [pending, start] = useTransition();
  const run = (fn: () => Promise<{ ok: boolean; error?: string }>) => start(async () => {
    const r = await fn();
    if (!r.ok) alert(r.error);
  });
  return (
    <div className={`flex gap-3 text-xs ${pending ? "opacity-50" : ""}`}>
      <Link href={`/admin/videos?edit=${id}`} className="text-brand-700 hover:underline">تعديل</Link>
      <button type="button" disabled={pending} onClick={() => run(() => setVideoPublished(id, !published))} className="text-brand-700 hover:underline">{published ? "إخفاء" : "نشر"}</button>
      <button type="button" disabled={pending} onClick={() => confirm(`حذف الشرح «${title}»؟`) && run(() => deleteVideo(id))} className="text-red-600 hover:underline">حذف</button>
    </div>
  );
}
