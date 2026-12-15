/* eslint-disable @next/next/no-img-element */
import { coverUrl } from "@/lib/urls";

const PALETTES = [
  ["#0b3326", "#c19a45"],
  ["#14563f", "#ecdcb4"],
  ["#3b2a17", "#d4b26a"],
  ["#1f3a4d", "#d4b26a"],
  ["#4a1f24", "#e2c987"],
  ["#0f4332", "#f5ecd6"],
];

function hash(s: string) {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return Math.abs(h);
}

export function BookCover({
  title,
  author,
  coverKey,
  className = "",
  priority = false,
}: {
  title: string;
  author?: string | null;
  coverKey?: string | null;
  className?: string;
  priority?: boolean;
}) {
  const src = coverUrl(coverKey);
  if (src) {
    return (
      <img
        src={src}
        alt={`غلاف كتاب ${title}`}
        loading={priority ? "eager" : "lazy"}
        decoding="async"
        className={`aspect-[2/3] w-full rounded-md object-cover shadow-md ${className}`}
      />
    );
  }
  // غلاف مولَّد تلقائياً عند عدم توفر صورة
  const [bg, fg] = PALETTES[hash(title) % PALETTES.length];
  return (
    <div
      role="img"
      aria-label={`غلاف كتاب ${title}`}
      className={`relative flex aspect-[2/3] w-full flex-col items-center justify-center overflow-hidden rounded-md p-4 text-center shadow-md ${className}`}
      style={{ background: bg, color: fg }}
    >
      <div className="absolute inset-2 rounded-sm border" style={{ borderColor: `${fg}66` }} />
      <div className="absolute inset-3.5 rounded-sm border" style={{ borderColor: `${fg}33` }} />
      <span className="mb-3 text-lg opacity-80">۞</span>
      <span className="font-display line-clamp-3 text-lg font-bold leading-snug sm:text-xl">{title}</span>
      {author && <span className="mt-3 line-clamp-2 text-xs opacity-80">{author}</span>}
      <span className="absolute bottom-0 top-0 right-0 w-2" style={{ background: `${fg}22` }} />
    </div>
  );
}
