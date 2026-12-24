"use client";

import Link from "next/link";
import { useTransition } from "react";
import { deleteStudyItem, setStudyItemPublished, type StudyKind } from "@/app/admin/(dashboard)/actions";

/** تعديل ونشر وحذف سؤال أو بطاقة. */
export function StudyRowActions({ kind, id, published, editHref }: { kind: StudyKind; id: string; published: boolean; editHref: string }) {
  const [pending, start] = useTransition();
  const run = (fn: () => Promise<{ ok: boolean; error?: string }>) => start(async () => {
    const r = await fn();
    if (!r.ok) alert(r.error);
  });
  return (
    <div className={`flex shrink-0 gap-3 text-xs ${pending ? "opacity-50" : ""}`}>
      <Link href={editHref} className="text-brand-700 hover:underline">تعديل</Link>
      <button type="button" disabled={pending} onClick={() => run(() => setStudyItemPublished(kind, id, !published))} className="text-brand-700 hover:underline">{published ? "إخفاء" : "نشر"}</button>
      <button type="button" disabled={pending} onClick={() => confirm(kind === "question" ? "حذف هذا السؤال؟" : "حذف هذه البطاقة؟") && run(() => deleteStudyItem(kind, id))} className="text-red-600 hover:underline">حذف</button>
    </div>
  );
}
