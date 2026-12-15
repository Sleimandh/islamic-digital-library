import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { DownloadIcon } from "@/components/icons";
import { decodeSlug } from "@/lib/params";
import { getBookBySlug } from "@/lib/queries";
import { bookUrl, downloadUrl, readUrl } from "@/lib/urls";

export const revalidate = 300;
export async function generateStaticParams() {
  return [];
}

export async function generateMetadata({ params }: PageProps<"/books/[slug]/read">): Promise<Metadata> {
  const book = await getBookBySlug(decodeSlug((await params).slug));
  if (!book) return {};
  return { title: `قراءة ${book.title} أونلاين`, alternates: { canonical: bookUrl(book.slug) }, robots: { index: false } };
}

export default async function ReadPage({ params }: PageProps<"/books/[slug]/read">) {
  const book = await getBookBySlug(decodeSlug((await params).slug));
  if (!book || !book.file_key) notFound();
  return (
    <div className="mx-auto max-w-7xl px-2 py-4 sm:px-6">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3 px-2">
        <div>
          <Link href={bookUrl(book.slug)} className="text-sm text-brand-700 hover:underline">← العودة إلى صفحة الكتاب</Link>
          <h1 className="font-display text-xl font-bold text-brand-900 sm:text-2xl">{book.title}</h1>
        </div>
        <div className="flex gap-2">
          <a href={readUrl(book.id)} target="_blank" rel="noopener nofollow" className="rounded-lg border border-gold-300 bg-white px-4 py-2 text-sm font-semibold hover:bg-brand-50">فتح في نافذة جديدة</a>
          <a href={downloadUrl(book.id)} rel="nofollow" className="flex items-center gap-2 rounded-lg bg-brand-800 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700">
            <DownloadIcon width={16} height={16} /> تحميل الكتاب مجاناً
          </a>
        </div>
      </div>
      <div className="overflow-hidden rounded-xl border border-gold-200 bg-white shadow-sm">
        <iframe src={readUrl(book.id)} title={`قراءة ${book.title}`} className="h-[82vh] w-full" />
      </div>
      <p className="mt-3 px-2 text-center text-xs text-muted">
        إن لم يظهر الكتاب في متصفحك (خاصة على الجوال)، استخدم «فتح في نافذة جديدة» أو حمّل الكتاب.
      </p>
    </div>
  );
}
