import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AuthorAvatar } from "@/components/AuthorCard";
import { BookGrid } from "@/components/BookCard";
import { Breadcrumbs, EmptyState, Pagination } from "@/components/ui";
import { formatNumber } from "@/lib/arabic";
import { SITE_URL } from "@/lib/env";
import { buildHref, decodeSlug, pageNum } from "@/lib/params";
import { PAGE_SIZE, getAuthorBySlug, searchBooks } from "@/lib/queries";
import { authorUrl } from "@/lib/urls";

export async function generateMetadata({ params }: PageProps<"/authors/[slug]">): Promise<Metadata> {
  const author = await getAuthorBySlug(decodeSlug((await params).slug));
  if (!author) return {};
  return {
    title: `${author.name}: ترجمته وكتبه PDF`,
    description: (author.bio || `كتب ${author.name} للتحميل المجاني بصيغة PDF.`).slice(0, 160),
    alternates: { canonical: authorUrl(author.slug) },
  };
}

export default async function AuthorPage({ params, searchParams }: PageProps<"/authors/[slug]">) {
  const author = await getAuthorBySlug(decodeSlug((await params).slug));
  if (!author) notFound();
  const page = pageNum(await searchParams);
  const { books, total } = await searchBooks({ authorId: author.id, sort: "downloads", page });
  const years = [author.birth_year && `ولد ${author.birth_year}`, author.death_year && `توفي ${author.death_year}`].filter(Boolean).join(" · ");

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Person",
    name: author.name,
    alternateName: author.full_name || undefined,
    description: author.bio?.slice(0, 500) || undefined,
    url: `${SITE_URL}${authorUrl(author.slug)}`,
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <Breadcrumbs items={[{ href: "/authors", label: "المؤلفون" }, { href: authorUrl(author.slug), label: author.name }]} />
      <section className="mb-12 flex flex-col gap-8 rounded-3xl border border-gold-200 bg-white p-6 sm:flex-row sm:p-10">
        <AuthorAvatar author={author} size="lg" />
        <div className="flex-1">
          <h1 className="font-display text-3xl font-bold text-brand-900 sm:text-4xl">{author.name}</h1>
          {author.full_name && <p className="mt-2 text-muted">{author.full_name}</p>}
          {years && <p className="mt-2 text-sm font-semibold text-gold-700">{years}</p>}
          <p className="mt-2 text-sm text-muted">{formatNumber(total)} كتاب في المكتبة</p>
          {author.bio && (
            <div className="prose-ar mt-6 border-t border-gold-200 pt-6 text-ink/90">
              <h2 className="mb-3 font-display text-xl font-bold text-brand-900">ترجمة المؤلف</h2>
              {author.bio.split(/\n+/).map((p, i) => <p key={i}>{p}</p>)}
            </div>
          )}
        </div>
      </section>
      <h2 className="mb-6 font-display text-2xl font-bold text-brand-900">كتب {author.name}</h2>
      {books.length ? <BookGrid books={books} /> : <EmptyState title="لا توجد كتب لهذا المؤلف بعد" />}
      <Pagination page={page} total={total} pageSize={PAGE_SIZE} makeHref={(p) => buildHref(authorUrl(author.slug), { page: p })} />
    </div>
  );
}
