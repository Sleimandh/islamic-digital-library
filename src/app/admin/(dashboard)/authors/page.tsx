import Link from "next/link";
import { Pagination } from "@/components/ui";
import { formatNumber, normalizeArabic } from "@/lib/arabic";
import { requireAdminPage } from "@/lib/auth";
import { buildHref, pageNum, str } from "@/lib/params";
import { authorUrl } from "@/lib/urls";

export const metadata = { title: "المؤلفون" };
const PER = 40;

export default async function AdminAuthors({ searchParams }: PageProps<"/admin/authors">) {
  const { db } = await requireAdminPage();
  const sp = await searchParams;
  const q = str(sp, "q").trim();
  const page = pageNum(sp);
  let query = db.from("authors").select("id, slug, name, death_year, is_featured, books(count)", { count: "exact" });
  if (q) query = query.ilike("name_normalized", `%${normalizeArabic(q).replace(/[%_]/g, "")}%`);
  const { data, count } = await query.order("name").range((page - 1) * PER, page * PER - 1);
  const rows = (data || []) as { id: string; slug: string; name: string; death_year: string | null; is_featured: boolean; books: { count: number }[] }[];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="font-display text-3xl font-bold text-brand-900">المؤلفون <span className="text-lg text-muted">({formatNumber(count ?? 0)})</span></h1>
        <Link href="/admin/authors/new" className="rounded-lg bg-brand-800 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700">+ إضافة مؤلف</Link>
      </div>
      <form className="flex gap-2"><input name="q" defaultValue={q} placeholder="بحث عن مؤلف…" className="h-10 flex-1 rounded-lg border border-gold-200 bg-white px-3 text-sm" /><button className="rounded-lg bg-brand-800 px-5 text-sm text-white">بحث</button></form>
      <div className="overflow-x-auto rounded-xl border border-gold-200 bg-white">
        <table className="w-full min-w-[560px] text-sm">
          <thead className="bg-beige text-right text-xs text-muted"><tr><th className="px-4 py-3">الاسم</th><th className="px-4 py-3">الوفاة</th><th className="px-4 py-3">الكتب</th><th className="px-4 py-3">مميز</th><th className="px-4 py-3"></th></tr></thead>
          <tbody className="divide-y divide-gold-100">
            {rows.map((a) => (
              <tr key={a.id} className="hover:bg-paper">
                <td className="px-4 py-3"><Link href={`/admin/authors/${a.id}`} className="font-semibold text-brand-900 hover:underline">{a.name}</Link></td>
                <td className="px-4 py-3 text-muted">{a.death_year || "—"}</td>
                <td className="px-4 py-3"><Link href={`/admin/books?author=${a.id}`} className="hover:underline">{formatNumber(a.books?.[0]?.count ?? 0)}</Link></td>
                <td className="px-4 py-3">{a.is_featured ? "★" : ""}</td>
                <td className="px-4 py-3 text-left"><Link href={authorUrl(a.slug)} target="_blank" className="text-xs text-muted hover:underline">عرض ↗</Link></td>
              </tr>
            ))}
            {rows.length === 0 && <tr><td colSpan={5} className="px-4 py-10 text-center text-muted">لا يوجد مؤلفون</td></tr>}
          </tbody>
        </table>
      </div>
      <Pagination page={page} total={count ?? 0} pageSize={PER} makeHref={(p) => buildHref("/admin/authors", { q, page: p })} />
    </div>
  );
}
