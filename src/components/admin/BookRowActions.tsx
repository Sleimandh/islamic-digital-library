"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { deleteBook, setBookFlag } from "@/app/admin/(dashboard)/actions";
import { EditIcon, StarIcon, TrashIcon } from "@/components/icons";

export function BookRowActions({ id, title, featured, published }: { id: string; title: string; featured: boolean; published: boolean }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const run = (fn: () => Promise<{ ok: boolean; error?: string }>) =>
    start(async () => {
      const r = await fn();
      if (!r.ok) alert(r.error || "حدث خطأ");
      router.refresh();
    });

  return (
    <div className={`flex items-center gap-1 ${pending ? "opacity-50" : ""}`}>
      <button type="button" title={featured ? "إزالة من المختارات" : "إضافة إلى المختارات"} onClick={() => run(() => setBookFlag(id, "is_featured", !featured))}
        className={`rounded-md p-1.5 ${featured ? "text-gold-600" : "text-muted hover:text-gold-600"}`}>
        <StarIcon width={18} height={18} fill={featured ? "currentColor" : "none"} />
      </button>
      <button type="button" onClick={() => run(() => setBookFlag(id, "is_published", !published))}
        className={`rounded-md px-2 py-1 text-xs font-semibold ${published ? "bg-brand-50 text-brand-700" : "bg-gray-100 text-gray-600"}`}>
        {published ? "منشور" : "مسودة"}
      </button>
      <Link href={`/admin/books/${id}`} title="تعديل" className="rounded-md p-1.5 text-muted hover:text-brand-700"><EditIcon width={18} height={18} /></Link>
      <button type="button" title="حذف" onClick={() => confirm(`حذف «${title}» نهائياً مع ملفه؟`) && run(() => deleteBook(id))}
        className="rounded-md p-1.5 text-muted hover:text-red-600"><TrashIcon width={18} height={18} /></button>
    </div>
  );
}
