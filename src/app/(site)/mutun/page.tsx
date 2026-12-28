import type { Metadata } from "next";
import Link from "next/link";
import { ChevronLeft, HeadphonesIcon } from "@/components/icons";
import { PageHeader } from "@/components/ui";
import { formatNumber, toArabicDigits } from "@/lib/arabic";
import { matnUrl, MUTUN, MUTUN_DESCRIPTION, MUTUN_NAME, MUTUN_PATH } from "@/lib/mutun";

export const metadata: Metadata = {
  title: MUTUN_NAME,
  description: MUTUN_DESCRIPTION,
  alternates: { canonical: MUTUN_PATH },
};

const STEPS = [
  { title: "استمع وتابع", text: "شغّل المتن فتُضيء كل كلمة حين ينطقها القارئ، واضغط على أي كلمة لتسمعها." },
  { title: "كرّر وأخفِ", text: "كرّر البيت أو المقطع حتى يثبت، ثم أخفِ الكلمات واختبر نفسك." },
  { title: "سمّع حفظك", text: "اقرأ من حفظك، فتظهر لك الكلمات التي أسقطتها أو بدّلتها، وتعيد نطق ما لم يُسمع جيداً." },
];

export default function MutunPage() {
  return (
    <>
      <PageHeader title={MUTUN_NAME} subtitle={MUTUN_DESCRIPTION} breadcrumbs={[{ href: MUTUN_PATH, label: MUTUN_NAME }]} />
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
        <h2 className="mb-6 font-display text-3xl font-bold text-brand-900">اختر متناً</h2>
        <ul className="grid gap-4 sm:gap-6 md:grid-cols-2 xl:grid-cols-3">
          {MUTUN.map((m) => (
            <li key={m.slug} data-reveal>
              <Link href={matnUrl(m.slug)} className="group flex h-full flex-col rounded-3xl border border-gold-200 bg-white p-6 transition duration-300 ease-out hover:-translate-y-1 hover:border-gold-400 hover:shadow-xl active:scale-[0.99] sm:p-8">
                <span className="text-sm font-semibold text-gold-700">{m.subject}</span>
                <span className="mt-1 font-display text-3xl font-bold leading-snug text-brand-900">{m.title}</span>
                <span className="mt-1 text-muted">{m.author}</span>
                <span className="mt-4 leading-8 text-ink/85">{m.description}</span>
                <span className="mt-auto flex flex-wrap items-center justify-between gap-3 pt-6">
                  <span className="flex items-center gap-2 text-sm text-muted">
                    <HeadphonesIcon width={18} height={18} />
                    {m.verses && `${toArabicDigits(m.verses)} بيتاً، `}{minutesLabel(m.duration)}
                  </span>
                  <span className="flex items-center gap-1 font-bold text-brand-700 transition group-hover:text-gold-700">ابدأ الحفظ <ChevronLeft width={18} height={18} /></span>
                </span>
              </Link>
            </li>
          ))}
        </ul>

        <h2 className="mb-6 mt-16 font-display text-3xl font-bold text-brand-900">كيف تحفظ هنا؟</h2>
        <ol className="grid gap-4 md:grid-cols-3">
          {STEPS.map((s, i) => (
            <li key={s.title} data-reveal className="rounded-2xl border border-gold-200 bg-white p-6">
              <span className="flex h-11 w-11 items-center justify-center rounded-full bg-brand-800 font-display text-xl font-bold text-gold-400">{toArabicDigits(i + 1)}</span>
              <h3 className="mt-4 font-display text-xl font-bold text-brand-900">{s.title}</h3>
              <p className="mt-2 leading-8 text-muted">{s.text}</p>
            </li>
          ))}
        </ol>
      </div>
    </>
  );
}

function minutesLabel(seconds: number): string {
  const n = Math.max(1, Math.round(seconds / 60));
  return `${formatNumber(n)} ${n >= 3 && n <= 10 ? "دقائق" : "دقيقة"}`;
}
