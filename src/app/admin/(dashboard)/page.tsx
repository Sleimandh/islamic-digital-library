import Link from "next/link";
import { formatNumber } from "@/lib/arabic";
import { requireAdminPage } from "@/lib/auth";
import { isR2Configured } from "@/lib/r2";
import { bookUrl } from "@/lib/urls";

export const metadata = { title: "الإحصاءات" };

function daysAgoIso(days: number) {
  return new Date(Date.now() - days * 864e5).toISOString();
}

export default async function AdminHome() {
  const { db } = await requireAdminPage();
  const since7 = daysAgoIso(7);
  const [books, authors, downloadsTotal, downloads7, daily, top, drafts, unread] = await Promise.all([
    db.from("books").select("id", { count: "exact", head: true }),
    db.from("authors").select("id", { count: "exact", head: true }),
    db.from("downloads").select("id", { count: "exact", head: true }),
    db.from("downloads").select("id", { count: "exact", head: true }).gte("created_at", since7),
    db.rpc("download_stats", { p_days: 30 }),
    db.from("books").select("id, slug, title, download_count").order("download_count", { ascending: false }).limit(10),
    db.from("books").select("id", { count: "exact", head: true }).eq("is_published", false),
    db.from("contact_messages").select("id", { count: "exact", head: true }).eq("is_read", false),
  ]);

  const days = (daily.data as { day: string; total: number }[]) || [];
  const maxDay = Math.max(1, ...days.map((d) => Number(d.total)));
  const cards = [
    { label: "إجمالي الكتب", value: books.count ?? 0 },
    { label: "المؤلفون", value: authors.count ?? 0 },
    { label: "إجمالي التحميلات", value: downloadsTotal.count ?? 0 },
    { label: "تحميلات آخر ٧ أيام", value: downloads7.count ?? 0 },
  ];

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="font-display text-3xl font-bold text-brand-900">الإحصاءات</h1>
        <div className="flex gap-2">
          <Link href="/admin/books/new" className="rounded-lg bg-brand-800 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700">+ إضافة كتاب</Link>
          <Link href="/admin/books/bulk" className="rounded-lg border border-gold-300 bg-white px-4 py-2 text-sm font-semibold hover:bg-brand-50">رفع جماعي</Link>
        </div>
      </div>

      {!isR2Configured && (
        <p className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
          تنبيه: لم تُضبط متغيرات Cloudflare R2 بعد، لذا لن يعمل رفع الملفات ولا تحميلها. راجع ملف README.
        </p>
      )}
      {(unread.count ?? 0) > 0 && (
        <p className="rounded-xl border border-brand-200 bg-brand-50 p-4 text-sm">
          لديك {formatNumber(unread.count!)} اقتراح أو رسالة جديدة من الزوار. <Link href="/admin/messages?unread=1" className="font-semibold text-brand-700 underline">اطّلع عليها</Link>
        </p>
      )}
      {(drafts.count ?? 0) > 0 && (
        <p className="rounded-xl border border-gold-300 bg-gold-100 p-4 text-sm">
          لديك {formatNumber(drafts.count!)} كتاب غير منشور (مسودة). <Link href="/admin/books?status=draft" className="font-semibold text-brand-700 underline">راجعها</Link>
        </p>
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map((c) => (
          <div key={c.label} className="rounded-2xl border border-gold-200 bg-white p-5">
            <p className="text-sm text-muted">{c.label}</p>
            <p className="mt-2 font-display text-4xl font-bold text-brand-900">{formatNumber(c.value)}</p>
          </div>
        ))}
      </div>

      <section className="rounded-2xl border border-gold-200 bg-white p-5">
        <h2 className="mb-4 font-display text-xl font-bold text-brand-900">التحميلات اليومية (آخر ٣٠ يوماً)</h2>
        <div className="flex h-48 items-end gap-1" dir="ltr">
          {days.map((d) => (
            <div key={d.day} className="group relative flex h-full flex-1 items-end">
              <div className="w-full rounded-t bg-brand-600 transition group-hover:bg-gold-500" style={{ height: `${(Number(d.total) / maxDay) * 100}%`, minHeight: Number(d.total) ? 2 : 0 }} />
              <span className="pointer-events-none absolute -top-7 left-1/2 hidden -translate-x-1/2 whitespace-nowrap rounded bg-ink px-2 py-0.5 text-xs text-white group-hover:block">
                {d.day.slice(5)}: {d.total}
              </span>
            </div>
          ))}
        </div>
      </section>

      <section className="rounded-2xl border border-gold-200 bg-white p-5">
        <h2 className="mb-4 font-display text-xl font-bold text-brand-900">الكتب الأكثر تحميلاً</h2>
        <ol className="divide-y divide-gold-100">
          {(top.data || []).map((b, i) => (
            <li key={b.id} className="flex items-center gap-3 py-2.5">
              <span className="w-6 text-center font-display text-gold-600">{formatNumber(i + 1)}</span>
              <Link href={`/admin/books/${b.id}`} className="flex-1 truncate hover:text-brand-700">{b.title}</Link>
              <Link href={bookUrl(b.slug)} target="_blank" className="text-xs text-muted hover:underline">عرض</Link>
              <span className="w-20 text-left text-sm font-semibold">{formatNumber(b.download_count)}</span>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}
