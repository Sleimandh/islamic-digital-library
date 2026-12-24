import Link from "next/link";
import { BookCover } from "@/components/BookCover";
import { DownloadIcon } from "@/components/icons";
import { formatNumber } from "@/lib/arabic";
import { bookUrl } from "@/lib/urls";
import type { Book } from "@/lib/types";

export function BookCard({ book, priority = false }: { book: Book; priority?: boolean }) {
  return (
    <article data-reveal className="group flex flex-col">
      <Link href={bookUrl(book.slug)} className="block transition duration-300 ease-out group-hover:-translate-y-2">
        <BookCover title={book.title} author={book.author?.name} coverKey={book.cover_key} priority={priority} className="transition-shadow duration-300 group-hover:shadow-xl" />
      </Link>
      <div className="mt-3 flex flex-1 flex-col">
        <h3 className="font-display text-[17px] font-bold leading-snug text-brand-900">
          <Link href={bookUrl(book.slug)} className="line-clamp-2 hover:text-brand-600">{book.title}</Link>
        </h3>
        {book.author && (
          <Link href={`/authors/${encodeURIComponent(book.author.slug)}`} className="mt-1 line-clamp-1 text-sm text-muted hover:text-gold-700">
            {book.author.name}
          </Link>
        )}
        <div className="mt-auto flex items-center justify-between pt-2 text-xs text-muted">
          {book.categories[0] ? (
            <Link href={`/categories/${book.categories[0].slug}`} className="rounded-full bg-brand-50 px-2 py-0.5 text-brand-700 hover:bg-brand-100">
              {book.categories[0].name}
            </Link>
          ) : <span />}
          <span className="flex items-center gap-1" title="عدد التحميلات">
            <DownloadIcon width={14} height={14} /> {formatNumber(book.download_count)}
          </span>
        </div>
      </div>
    </article>
  );
}

export function BookGrid({ books, priorityCount = 0 }: { books: Book[]; priorityCount?: number }) {
  return (
    <div className="grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 sm:gap-x-6">
      {books.map((b, i) => (
        <BookCard key={b.id} book={b} priority={i < priorityCount} />
      ))}
    </div>
  );
}
