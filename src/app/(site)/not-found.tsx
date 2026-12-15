import Link from "next/link";
import { SearchBar } from "@/components/SearchBar";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-2xl px-4 py-24 text-center">
      <p className="font-display text-7xl text-gold-500">٤٠٤</p>
      <h1 className="mt-4 font-display text-3xl font-bold text-brand-900">الصفحة غير موجودة</h1>
      <p className="mt-3 text-muted">ربما نُقلت الصفحة أو حُذفت. جرّب البحث عن الكتاب الذي تريده.</p>
      <div className="mt-8"><SearchBar size="md" /></div>
      <Link href="/" className="mt-6 inline-block font-semibold text-brand-700 hover:underline">العودة إلى الرئيسية</Link>
    </div>
  );
}
