import type { CategoryQuote as Quote } from "@/lib/category-quotes";

/** بطاقة آية/اقتباس بخط النسخ (أميري) بألوان الموقع الأخضر والذهبي. */
export function CategoryQuote({ quote }: { quote: Quote }) {
  return (
    <figure className="relative mx-auto w-full max-w-xl rounded-2xl border border-gold-400/40 bg-brand-950/35 px-6 py-6 text-center shadow-[0_0_0_1px_rgba(212,178,106,0.08)_inset] backdrop-blur-[1px] sm:px-8 sm:py-7">
      <span aria-hidden className="absolute inset-2 rounded-xl border border-gold-400/15" />
      <span aria-hidden className="mx-auto mb-3 block h-px w-24 bg-gradient-to-l from-transparent via-gold-400 to-transparent" />
      <blockquote className="font-display text-[1.45rem] leading-[2.4] text-gold-100 sm:text-[1.7rem] sm:leading-[2.5]">
        {quote.quran && <span className="text-gold-400">﴿</span>}
        {quote.text}
        {quote.quran && <span className="text-gold-400">﴾</span>}
      </blockquote>
      <figcaption className="mt-2 font-display text-base text-gold-400">[{quote.source}]</figcaption>
      <span aria-hidden className="mx-auto mt-3 block h-px w-24 bg-gradient-to-l from-transparent via-gold-400 to-transparent" />
    </figure>
  );
}
