import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { DownloadIcon } from "@/components/icons";
import { decodeSlug } from "@/lib/params";
import { getBookBySlug } from "@/lib/queries";
import { formatNumber, volumeName } from "@/lib/arabic";
import { bookUrl, downloadUrl, readPageUrl, readUrl } from "@/lib/urls";

export const revalidate = 300;
export async function generateStaticParams() {
  return [];
}

export async function generateMetadata({ params }: PageProps<"/books/[slug]/read">): Promise<Metadata> {
  const book = await getBookBySlug(decodeSlug((await params).slug));
  if (!book) return {};
  return { title: `قراءة ${book.title} أونلاين`, alternates: { canonical: bookUrl(book.slug) }, robots: { index: false } };
}

export default async function ReadPage({ params, searchParams }: PageProps<"/books/[slug]/read">) {
  const book = await getBookBySlug(decodeSlug((await params).slug));
  if (!book) notFound();
  const volumes = book.volumes;
  const vParam = Number((await searchParams).v);
  const current = volumes.length ? volumes.find((v) => v.volume_number === vParam) ?? volumes[0] : null;
  if (!current && !book.file_key) notFound();
  const vn = current?.volume_number ?? null;
  return (
    <div className="mx-auto max-w-7xl px-2 py-4 sm:px-6">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3 px-2">
        <div>
          <Link href={bookUrl(book.slug)} className="text-sm text-brand-700 hover:underline">← العودة إلى صفحة الكتاب</Link>
          <h1 className="font-display text-xl font-bold text-brand-900 sm:text-2xl">{book.title}</h1>
          {current && <p className="text-sm font-semibold text-gold-700">{volumeName(current)}</p>}
        </div>
        <div className="flex gap-2">
          <a href={readUrl(book.id, vn)} target="_blank" rel="noopener nofollow" className="rounded-lg border border-gold-300 bg-white px-4 py-2 text-sm font-semibold hover:bg-brand-50">فتح في نافذة جديدة</a>
          <a href={downloadUrl(book.id, vn)} rel="nofollow" className="flex items-center gap-2 rounded-lg bg-brand-800 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700">
            <DownloadIcon width={16} height={16} /> {current ? "تحميل هذا المجلد" : "تحميل الكتاب مجاناً"}
          </a>
        </div>
      </div>
      {volumes.length > 1 && (
        <nav aria-label="مجلدات الكتاب" className="mb-3 flex flex-wrap gap-2 px-2">
          {volumes.map((v) => (
            <Link key={v.id} href={readPageUrl(book.slug, v.volume_number)} title={volumeName(v)}
              aria-current={v.volume_number === vn ? "page" : undefined}
              className={`rounded-lg border px-3 py-1.5 text-sm font-semibold ${v.volume_number === vn ? "border-brand-800 bg-brand-800 text-white" : "border-gold-300 bg-white text-brand-900 hover:bg-brand-50"}`}>
              المجلد {formatNumber(v.volume_number)}
            </Link>
          ))}
        </nav>
      )}
      <div className="overflow-hidden rounded-xl border border-gold-200 bg-white shadow-sm">
        <iframe key={vn ?? 0} src={readUrl(book.id, vn)} title={`قراءة ${book.title}${current ? ` - ${volumeName(current)}` : ""}`} className="h-[82vh] w-full" />
      </div>
      <p className="mt-3 px-2 text-center text-xs text-muted">
        إن لم يظهر الكتاب في متصفحك (خاصة على الجوال)، استخدم «فتح في نافذة جديدة» أو حمّل الملف.
      </p>
    </div>
  );
}
