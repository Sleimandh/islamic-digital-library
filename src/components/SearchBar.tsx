import { SearchIcon } from "@/components/icons";

/** نموذج بحث يعمل دون JavaScript (GET إلى /search). */
export function SearchBar({ defaultValue = "", size = "lg", category }: { defaultValue?: string; size?: "lg" | "md"; category?: string }) {
  const big = size === "lg";
  return (
    <form action="/search" method="get" role="search" className="relative w-full">
      <label htmlFor={`q-${size}`} className="sr-only">ابحث عن كتاب أو مؤلف</label>
      <input
        id={`q-${size}`}
        name="q"
        type="search"
        defaultValue={defaultValue}
        placeholder="ابحث عن كتاب أو مؤلف…"
        autoComplete="off"
        className={`w-full rounded-full border border-gold-300 bg-white text-ink shadow-lg shadow-brand-950/10 outline-none transition placeholder:text-muted/80 focus:border-gold-500 focus:ring-4 focus:ring-gold-400/25 ${big ? "h-16 pr-7 pl-36 text-lg" : "h-12 pr-5 pl-28 text-base"}`}
      />
      {category && <input type="hidden" name="category" value={category} />}
      <button
        type="submit"
        className={`absolute top-1/2 left-2 flex -translate-y-1/2 items-center gap-2 rounded-full bg-brand-800 font-semibold text-white transition hover:bg-brand-700 ${big ? "h-12 px-6" : "h-9 px-4 text-sm"}`}
      >
        <SearchIcon width={18} height={18} /> بحث
      </button>
    </form>
  );
}
