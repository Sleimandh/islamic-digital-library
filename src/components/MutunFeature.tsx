import Link from "next/link";
import type { CSSProperties } from "react";
import { ChevronLeft, HeadphonesIcon, MicIcon } from "@/components/icons";
import { formatNumber } from "@/lib/arabic";
import { FEATURED_MUTUN, matnUrl, MUTUN, MUTUN_DESCRIPTION, MUTUN_NAME, MUTUN_PATH } from "@/lib/mutun";

// مطلع تحفة الأطفال
const DEMO = [
  ["يَقُولُ", "رَاجِي", "رَحْمَةِ", "الغَفُورِ"],
  ["دَوْماً", "سُلَيْمَانُ", "هُوَ", "الجَمْزُورِي"],
];
const STEP = 0.7;
const TOTAL = 10;

/** لوحة «حفظ المتون» البارزة: أول ما يراه الزائر بعد الواجهة. */
export function MutunFeature({ id = "mutun-title" }: { id?: string }) {
  return (
    <section aria-labelledby={id} className="mutun-panel relative isolate overflow-hidden rounded-[2rem] px-4 pb-8 pt-9 text-brand-950 sm:rounded-[2.75rem] sm:px-10 sm:py-12 lg:px-14">
      <div className="grid items-center gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] lg:gap-12">
        <div className="text-center lg:text-right">
          <h2 id={id} className="font-display text-5xl font-bold leading-tight text-brand-900 sm:text-6xl lg:text-7xl">{MUTUN_NAME}</h2>
          <p className="mx-auto mt-4 max-w-xl text-base leading-8 text-brand-950/85 sm:text-lg lg:mx-0">{MUTUN_DESCRIPTION}</p>
          <Link href={MUTUN_PATH} className="mt-6 inline-flex items-center gap-2 rounded-full bg-brand-800 px-8 py-3.5 text-lg font-bold text-white shadow-lg shadow-brand-900/30 transition duration-300 ease-out hover:-translate-y-0.5 hover:bg-brand-700 active:scale-[0.97]">
            ابدأ الحفظ <ChevronLeft width={20} height={20} strokeWidth={2.4} />
          </Link>
        </div>

        <div aria-hidden data-ambient className="rounded-3xl border border-gold-600/40 bg-paper/85 px-4 py-6 text-center shadow-inner sm:px-8 sm:py-8">
          <div className="isolate font-display text-[1.65rem] leading-[2] text-brand-900 sm:text-4xl sm:leading-[2]">
            {DEMO.map((half, h) => (
              <p key={h} className="whitespace-nowrap">
                {half.map((w, i) => (
                  <span key={w} className="demo-word" style={{ "--demo-total": `${TOTAL}s`, "--demo-delay": `${(h * half.length + i) * STEP}s` } as CSSProperties}>{w}</span>
                ))}
              </p>
            ))}
          </div>
          <div className="mt-5 flex flex-wrap justify-center gap-x-6 gap-y-2 text-sm font-semibold text-gold-700">
            <span className="flex items-center gap-2"><HeadphonesIcon width={18} height={18} /> استمع وتابع الكلمات</span>
            <span className="flex items-center gap-2"><MicIcon width={18} height={18} /> سمّع واعرف أخطاءك</span>
          </div>
        </div>
      </div>

      <ul className="mt-8 grid grid-cols-2 gap-2.5 sm:gap-4 lg:grid-cols-4">
        {FEATURED_MUTUN.map((m) => (
          <li key={m.slug}>
            <Link href={matnUrl(m.slug)} className="flex h-full flex-col justify-center rounded-2xl border border-gold-600/40 bg-paper/80 px-3 py-4 text-center transition duration-300 ease-out hover:-translate-y-1 hover:bg-white hover:shadow-lg active:scale-[0.98]">
              <span className="font-display text-lg font-bold leading-snug text-brand-900 sm:text-xl">{m.title}</span>
              <span className="mt-1 text-sm text-gold-700">{m.subject}</span>
            </Link>
          </li>
        ))}
      </ul>
      <p className="mt-6 text-center">
        <Link href={MUTUN_PATH} className="inline-flex items-center gap-2 rounded-full border border-brand-800/40 px-6 py-3 font-bold text-brand-900 transition duration-300 ease-out hover:bg-white/70 active:scale-[0.97]">
          كل المتون ({formatNumber(MUTUN.length)}) <ChevronLeft width={18} height={18} strokeWidth={2.4} />
        </Link>
      </p>
    </section>
  );
}
