/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { formatNumber } from "@/lib/arabic";
import { authorUrl, coverUrl } from "@/lib/urls";
import type { Author } from "@/lib/types";

export function AuthorAvatar({ author, size = "md" }: { author: Pick<Author, "name" | "photo_key">; size?: "md" | "lg" }) {
  const cls = size === "lg" ? "h-28 w-28 text-4xl" : "h-16 w-16 text-2xl";
  const src = coverUrl(author.photo_key);
  if (src) return <img src={src} alt={author.name} className={`${cls} shrink-0 rounded-full border-2 border-gold-300 object-cover`} loading="lazy" />;
  const letter = author.name
    .replace(/^(شيخ الإسلام|الإمام|الشيخ|العلامة|الحافظ|القاضي)\s+/, "")
    .replace(/^ال/, "")
    .trim()
    .charAt(0);
  return (
    <span className={`${cls} flex shrink-0 items-center justify-center rounded-full border-2 border-gold-300 bg-brand-800 font-display text-gold-300`}>
      {letter}
    </span>
  );
}

export function AuthorCard({ author }: { author: Author & { book_count?: number } }) {
  const years = [author.birth_year, author.death_year].filter(Boolean).join(" – ");
  return (
    <Link data-reveal href={authorUrl(author.slug)} className="flex items-center gap-4 rounded-2xl border border-gold-200 bg-white p-4 transition duration-300 ease-out hover:-translate-y-1 hover:border-gold-400 hover:shadow-lg">
      <AuthorAvatar author={author} />
      <div className="min-w-0">
        <p className="font-display text-lg font-bold text-brand-900 line-clamp-1">{author.name}</p>
        {years && <p className="text-xs text-gold-700">{years}</p>}
        {typeof author.book_count === "number" && <p className="mt-1 text-xs text-muted">{formatNumber(author.book_count)} كتاب</p>}
      </div>
    </Link>
  );
}
