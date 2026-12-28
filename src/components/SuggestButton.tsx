"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { buildHref } from "@/lib/params";

// زر عائم يظهر في كل صفحات الموقع لإرسال اقتراح أو بلاغ
export function SuggestButton() {
  const pathname = usePathname();
  if (pathname.startsWith("/suggest") || pathname.startsWith("/contact") || pathname.endsWith("/read")) return null;
  // في الاختبارات والبطاقات يغطي الزر «التالي» على الجوال
  if (/^\/categories\/[^/]+\/(test|cards)(\/|$)/.test(pathname)) return null;
  // مشغّل المتن وشريط التسميع يشغلان أسفل الشاشة
  if (/^\/mutun\/./.test(pathname)) return null;
  return (
    <Link
      href={buildHref("/suggest", { from: pathname })}
      style={{ viewTransitionName: "suggest-button" }}
      className="fixed bottom-5 left-5 z-30 flex items-center gap-2 rounded-full border border-gold-400 bg-brand-800 px-4 py-3 text-sm font-semibold text-white shadow-lg shadow-brand-900/30 transition duration-300 ease-out hover:-translate-y-1 hover:bg-brand-700 active:scale-95"
    >
      <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2Z" />
        <path d="M12 7v6M9 10h6" />
      </svg>
      اقترح علينا
    </Link>
  );
}
