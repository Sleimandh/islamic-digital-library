import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BookCover } from "@/components/BookCover";
import { BookGrid } from "@/components/BookCard";
import { FavoriteButton, ShareButton } from "@/components/BookActions";
import { BookOpenIcon, DownloadIcon } from "@/components/icons";
import { Breadcrumbs, SectionHeading } from "@/components/ui";
import { formatDate, formatFileSize, formatNumber } from "@/lib/arabic";
import { SITE_NAME, SITE_URL } from "@/lib/env";
import { buildHref, decodeSlug } from "@/lib/params";
import { getBookBySlug, getRelatedBooks } from "@/lib/queries";
import { authorUrl, bookUrl, coverUrl, downloadUrl } from "@/lib/urls";

export const revalidate = 300;
export async function generateStaticParams() {
  return [];
}

export async function generateMetadata({ params }: PageProps<"/books/[slug]">): Promise<Metadata> {
  const book = await getBookBySlug(decodeSlug((await params).slug));
  if (!book) return {};
  const title = `${book.title}${book.author ? ` - ${book.author.name}` : ""} PDF`;
  const description = (book.description || `تحميل كتاب ${book.title} مجاناً بصيغة PDF.`).slice(0, 160);
  const cover = coverUrl(book.cover_key);
  return {
    title,
    description,
    alternates: { canonical: bookUrl(book.slug) },
    openGraph: { type: "book", title, description, images: cover ? [{ url: cover }] : undefined },
  };
}

export default async function BookPage({ params }: PageProps<"/books/[slug]">) {
  const book = await getBookBySlug(decodeSlug((await params).slug));
  if (!book) notFound();
  const related = await getRelatedBooks(book);
  const url = `${SITE_URL}${bookUrl(book.slug)}`;
  const size = formatFileSize(book.file_size);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Book",
    name: book.title,
    author: book.author ? { "@type": "Person", name: book.author.name, url: `${SITE_URL}${authorUrl(book.author.slug)}` } : undefined,
    inLanguage: "ar",
    numberOfPages: book.pages || undefined,
    bookFormat: "https://schema.org/EBook",
    genre: book.categories.map((c) => c.name),
    description: book.description || undefined,
    image: book.cover_key ? `${SITE_URL}${coverUrl(book.cover_key)}` : undefined,
    url,
    publisher: book.publisher || undefined,
    isAccessibleForFree: true,
    provider: { "@type": "Organization", name: SITE_NAME },
  };

  const details: [string, React.ReactNode][] = [
    ["المؤلف", book.author ? <Link href={authorUrl(book.author.slug)} className="text-brand-700 hover:underline">{book.author.name}</Link> : "—"],
    ["التصنيف", book.categories.length ? (
      <span className="flex flex-wrap gap-1.5">{book.categories.map((c) => (
        <Link key={c.id} href={`/categories/${c.slug}`} className="rounded-full bg-brand-50 px-2.5 py-0.5 text-sm text-brand-700 hover:bg-brand-100">{c.name}</Link>
      ))}</span>
    ) : "—"],
    ["عدد الصفحات", book.pages ? formatNumber(book.pages) : "غير محدد"],
    ["اللغة", book.language],
    ["صيغة الملف", "PDF"],
    ...(size ? [["حجم الملف", size] as [string, React.ReactNode]] : []),
    ...(book.publisher ? [["الناشر", book.publisher] as [string, React.ReactNode]] : []),
    ...(book.edition ? [["الطبعة", book.edition] as [string, React.ReactNode]] : []),
    ["عدد التحميلات", formatNumber(book.download_count)],
    ["تاريخ الإضافة", formatDate(book.created_at)],
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <Breadcrumbs items={[
        ...(book.categories[0] ? [{ href: `/categories/${book.categories[0].slug}`, label: book.categories[0].name }] : [{ href: "/books", label: "الكتب" }]),
        { href: bookUrl(book.slug), label: book.title },
      ]} />

      <article className="grid gap-10 lg:grid-cols-[300px_1fr]">
        <aside className="mx-auto w-full max-w-[300px] space-y-3">
          <BookCover title={book.title} author={book.author?.name} coverKey={book.cover_key} priority className="shadow-2xl" />
          {book.file_key ? (
            <>
              <a href={downloadUrl(book.id)} rel="nofollow" className="flex w-full items-center justify-center gap-2 rounded-xl bg-brand-800 px-4 py-4 text-lg font-bold text-white shadow-lg shadow-brand-900/20 transition hover:bg-brand-700">
                <DownloadIcon /> تحميل الكتاب مجاناً
              </a>
              <Link href={`${bookUrl(book.slug)}/read`} className="flex w-full items-center justify-center gap-2 rounded-xl border-2 border-gold-500 bg-gold-100 px-4 py-3 font-semibold text-brand-900 hover:bg-gold-200/70">
                <BookOpenIcon /> قراءة الكتاب أونلاين
              </Link>
            </>
          ) : (
            <p className="rounded-xl bg-beige p-4 text-center text-sm text-muted">ملف الكتاب غير متوفر حالياً.</p>
          )}
          <div className="grid grid-cols-2 gap-2">
            <FavoriteButton bookId={book.id} />
            <ShareButton title={book.title} url={url} />
          </div>
          <Link href={buildHref("/suggest", { type: "error", book: book.title, from: bookUrl(book.slug) })} className="block text-center text-sm text-muted hover:text-brand-700 hover:underline">
            وجدت خطأً في هذا الكتاب؟ أبلغنا
          </Link>
        </aside>

        <div>
          <h1 className="font-display text-3xl font-bold leading-snug text-brand-900 sm:text-4xl">{book.title}</h1>
          {book.subtitle && <p className="mt-2 font-display text-xl text-gold-700">{book.subtitle}</p>}
          {book.author && (
            <p className="mt-3 text-lg">تأليف: <Link href={authorUrl(book.author.slug)} className="font-semibold text-brand-700 hover:underline">{book.author.name}</Link></p>
          )}

          <dl className="mt-8 grid overflow-hidden rounded-2xl border border-gold-200 bg-white sm:grid-cols-2">
            {details.map(([k, v]) => (
              <div key={k} className="flex items-start gap-3 border-b border-gold-100 px-5 py-3.5 sm:[&:nth-last-child(-n+2)]:border-b-0">
                <dt className="w-28 shrink-0 text-sm text-muted">{k}</dt>
                <dd className="font-medium">{v}</dd>
              </div>
            ))}
          </dl>

          {book.description && (
            <section className="mt-10">
              <h2 className="mb-4 font-display text-2xl font-bold text-brand-900">نبذة عن الكتاب</h2>
              <div className="prose-ar text-ink/90">
                {book.description.split(/\n+/).map((p, i) => <p key={i}>{p}</p>)}
              </div>
            </section>
          )}
        </div>
      </article>

      {related.length > 0 && (
        <section className="mt-20">
          <SectionHeading title="كتب ذات صلة" />
          <BookGrid books={related} />
        </section>
      )}
    </div>
  );
}
