import { SearchIcon } from "@/components/icons";
import { FAQIEH_PATH } from "@/lib/faqieh-tabs";

/** نموذج البحث في دروس العلماء؛ يعمل دون JavaScript (GET إلى صفحة القسم). */
export function FaqiehSearchForm({ defaultValue = "", tab }: { defaultValue?: string; tab?: string }) {
  return (
    <form action={FAQIEH_PATH} method="get" role="search" className="relative w-full">
      <label htmlFor="faqieh-q" className="sr-only">ابحث عن كلمة في دروس العلماء</label>
      <input
        id="faqieh-q"
        name="q"
        type="search"
        required
        minLength={3}
        maxLength={200}
        defaultValue={defaultValue}
        placeholder="اكتب كلمة أو عبارة…"
        autoComplete="off"
        className="h-14 w-full rounded-full border border-gold-400 bg-white pr-6 pl-28 text-base text-ink shadow-lg shadow-brand-950/10 outline-none transition placeholder:text-muted/80 focus:border-gold-500 focus:ring-4 focus:ring-gold-400/25 sm:h-16 sm:pl-36 sm:text-lg"
      />
      {tab && <input type="hidden" name="in" value={tab} />}
      <button type="submit" className="absolute left-2 top-1/2 flex h-10 -translate-y-1/2 items-center gap-2 rounded-full bg-brand-800 px-4 font-semibold text-white transition hover:bg-brand-700 sm:h-12 sm:px-6">
        <SearchIcon width={18} height={18} /> بحث
      </button>
    </form>
  );
}
