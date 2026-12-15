import type { Metadata } from "next";
import Link from "next/link";
import { AuthorCard } from "@/components/AuthorCard";
import { EmptyState, PageHeader, Pagination } from "@/components/ui";
import { ARABIC_LETTERS, formatNumber } from "@/lib/arabic";
import { buildHref, pageNum, str } from "@/lib/params";
import { getAuthors } from "@/lib/queries";

export const metadata: Metadata = {
  title: "دليل المؤلفين",
  description: "دليل العلماء والمؤلفين مرتباً أبجدياً مع تراجمهم وكتبهم المتاحة للتحميل.",
  alternates: { canonical: "/authors" },
};

const PER_PAGE = 48;

export default async function AuthorsPage({ searchParams }: PageProps<"/authors">) {
  const sp = await searchParams;
  const letter = ARABIC_LETTERS.includes(str(sp, "letter")) ? str(sp, "letter") : "";
  const q = str(sp, "q").trim().slice(0, 100);
  const page = pageNum(sp);
  const { authors, total } = await getAuthors({ letter: letter || undefined, q: q || undefined, limit: PER_PAGE, page });

  return (
    <>
      <PageHeader title="مؤلفين" subtitle="دليل العلماء والمؤلفين: تصفّحهم أبجدياً، واطّلع على تراجمهم وكتبهم." breadcrumbs={[{ href: "/authors", label: "المؤلفون" }]}>
        <form action="/authors" method="get" className="mt-8 flex max-w-xl gap-2">
          <input name="q" defaultValue={q} placeholder="ابحث عن مؤلف…" className="h-12 flex-1 rounded-full border border-gold-300 bg-white px-5 text-ink focus:outline-none focus:ring-4 focus:ring-gold-400/25" />
          <button className="h-12 rounded-full bg-gold-500 px-6 font-semibold text-brand-950 hover:bg-gold-400">بحث</button>
        </form>
      </PageHeader>
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
        <nav aria-label="الحروف" className="mb-10 flex flex-wrap justify-center gap-1.5">
          <Link href="/authors" className={`flex h-10 min-w-10 items-center justify-center rounded-lg border px-3 text-sm font-semibold ${!letter ? "border-brand-800 bg-brand-800 text-white" : "border-gold-200 bg-white hover:bg-brand-50"}`}>الكل</Link>
          {ARABIC_LETTERS.map((l) => (
            <Link key={l} href={buildHref("/authors", { letter: l })} aria-current={l === letter ? "true" : undefined}
              className={`flex h-10 w-10 items-center justify-center rounded-lg border font-display text-lg ${l === letter ? "border-brand-800 bg-brand-800 text-white" : "border-gold-200 bg-white hover:bg-brand-50"}`}>
              {l}
            </Link>
          ))}
        </nav>
        <p className="mb-6 text-muted">{formatNumber(total)} مؤلف{letter ? ` في حرف «${letter}»` : ""}</p>
        {authors.length ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {authors.map((a) => <AuthorCard key={a.id} author={a} />)}
          </div>
        ) : (
          <EmptyState title="لا يوجد مؤلفون مطابقون" />
        )}
        <Pagination page={page} total={total} pageSize={PER_PAGE} makeHref={(p) => buildHref("/authors", { letter, q, page: p })} />
      </div>
    </>
  );
}
