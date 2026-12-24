import { ChevronLeft, PlayIcon } from "@/components/icons";
import { formatNumber, toArabicDigits } from "@/lib/arabic";
import type { FaqiehResult } from "@/lib/faqieh";

const card = "group block h-full rounded-2xl border border-gold-200 bg-white transition duration-300 ease-out hover:-translate-y-1 hover:border-gold-400 hover:shadow-xl active:scale-[0.99]";

/** مقاطع من كلام العلماء: كل نتيجة تفتح الدرس عند لحظة ورود الكلمة. */
function TranscriptCard({ r }: { r: FaqiehResult }) {
  return (
    <a href={r.url} target="_blank" rel="noopener nofollow" className={`${card} p-5 sm:p-6`}>
      <p dir="auto" className="text-lg leading-9 text-ink">
        {r.excerpt?.map((part, i) => part.hit
          ? <mark key={i} className="rounded bg-gold-200 px-1 font-semibold text-brand-900">{part.text}</mark>
          : <span key={i}>{part.text}</span>)}
      </p>
      <div className="mt-4 flex items-center justify-between gap-4 border-t border-gold-100 pt-4">
        <span dir="auto" className="line-clamp-2 font-display text-base font-bold text-brand-900">{r.title}</span>
        <span className="flex shrink-0 items-center gap-1.5 rounded-full bg-brand-800 px-3 py-1.5 text-xs font-semibold text-white transition group-hover:bg-brand-700">
          <PlayIcon width={14} height={14} /> {r.timestamp ? toArabicDigits(r.timestamp) : "استمع"}
        </span>
      </div>
    </a>
  );
}

function MediaCard({ r }: { r: FaqiehResult }) {
  return (
    <a href={r.url} target="_blank" rel="noopener nofollow" className={`${card} overflow-hidden`}>
      <span className="pattern-bg relative flex aspect-video items-center justify-center text-gold-400">
        <PlayIcon width={40} height={40} />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {r.thumbnail && <img src={r.thumbnail} alt="" loading="lazy" referrerPolicy="no-referrer" className="absolute inset-0 h-full w-full object-cover" />}
      </span>
      <span className="block p-4">
        <span dir="auto" className="line-clamp-2 font-display text-lg font-bold leading-8 text-brand-900">{r.title}</span>
        {r.by && <span className="mt-1 block text-sm text-gold-700">{r.by}</span>}
        <span className="mt-2 flex flex-wrap gap-x-4 text-xs text-muted">
          {r.mediaCount !== undefined && <span>عدد الدروس: {formatNumber(r.mediaCount)}</span>}
          {r.detail && <span>{toArabicDigits(r.detail)}</span>}
        </span>
      </span>
    </a>
  );
}

export function FaqiehResults({ results, transcripts }: { results: FaqiehResult[]; transcripts: boolean }) {
  return (
    <ul className={`grid gap-4 ${transcripts ? "lg:grid-cols-2" : "sm:grid-cols-2 lg:grid-cols-3"}`}>
      {results.map((r) => <li key={r.id} data-reveal>{transcripts ? <TranscriptCard r={r} /> : <MediaCard r={r} />}</li>)}
    </ul>
  );
}

export function OpenFaqieh({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noopener" className="inline-flex items-center gap-2 rounded-full border border-gold-400 bg-white px-6 py-3 font-semibold text-brand-800 transition hover:-translate-y-0.5 hover:bg-gold-100">
      {children} <ChevronLeft width={18} height={18} />
    </a>
  );
}
