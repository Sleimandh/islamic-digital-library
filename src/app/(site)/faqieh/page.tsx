import type { Metadata } from "next";
import Link from "next/link";
import { FaqiehResults, OpenFaqieh } from "@/components/FaqiehResults";
import { FaqiehSearchForm } from "@/components/FaqiehSearchForm";
import { ChevronLeft, ChevronRight } from "@/components/icons";
import { EmptyState, PageHeader } from "@/components/ui";
import { toArabicDigits } from "@/lib/arabic";
import { FAQIEH_MAX_QUERY, FAQIEH_MIN_QUERY, searchFaqieh } from "@/lib/faqieh";
import { FAQIEH_NAME, FAQIEH_PATH, FAQIEH_TABS, FAQIEH_URL } from "@/lib/faqieh-tabs";
import { buildHref, pageNum, str } from "@/lib/params";

const DESCRIPTION = "ابحث عن أي كلمة قيلت في دروس العلماء ومحاضراتهم، وانتقل إلى موضعها في الدرس مباشرة.";

export async function generateMetadata({ searchParams }: PageProps<"/faqieh">): Promise<Metadata> {
  const q = str(await searchParams, "q").trim();
  return {
    title: q ? `«${q}» في دروس العلماء` : FAQIEH_NAME,
    description: DESCRIPTION,
    alternates: { canonical: FAQIEH_PATH },
    ...(q && { robots: { index: false, follow: false } }),
  };
}

const EXAMPLES = ["الإخلاص", "صلاة الجماعة", "بر الوالدين", "طلب العلم", "الصبر على البلاء"];
const STEPS = [
  { title: "اكتب كلمة أو عبارة", text: "يجري البحث في نصوص الدروس المفرّغة، لا في عناوينها فقط." },
  { title: "اقرأ موضعها في الكلام", text: "تظهر لك الجملة التي وردت فيها الكلمة واسم الدرس ووقتها فيه." },
  { title: "استمع من اللحظة نفسها", text: "اضغط على النتيجة ليُفتح الدرس في منصة فقيه عند ذلك الموضع." },
];

export default async function FaqiehPage({ searchParams }: PageProps<"/faqieh">) {
  const sp = await searchParams;
  const q = str(sp, "q").trim().slice(0, FAQIEH_MAX_QUERY);
  const tab = FAQIEH_TABS.find((t) => t.value === str(sp, "in")) ?? FAQIEH_TABS[0];
  const page = Math.min(pageNum(sp), 100);
  const tooShort = q.length > 0 && q.length < FAQIEH_MIN_QUERY;
  const search = q && !tooShort ? await searchFaqieh(q, tab, page) : null;

  const href = (p: { in?: string; page?: number; q?: string }) => buildHref(FAQIEH_PATH, { q, in: tab.value, ...p });
  const pageCls = "flex h-11 items-center gap-2 rounded-lg border border-gold-200 bg-white px-4 text-sm font-semibold text-brand-800 hover:bg-brand-50";

  return (
    <>
      <PageHeader title={FAQIEH_NAME} subtitle={DESCRIPTION} breadcrumbs={[{ href: "/categories", label: "التصنيفات" }, { href: FAQIEH_PATH, label: FAQIEH_NAME }]}>
        <div className="mt-8 max-w-3xl">
          <FaqiehSearchForm defaultValue={q} tab={tab.value} />
          <p className="mt-3 text-sm text-gold-200">النتائج من منصة «فقيه» المجانية</p>
        </div>
      </PageHeader>

      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
        {q ? (
          <>
            <nav aria-label="مجال البحث" className="mb-8 flex flex-wrap gap-2">
              {FAQIEH_TABS.map((t) => (
                <Link key={t.value} href={href({ in: t.value })} prefetch={false} aria-current={t === tab ? "page" : undefined}
                  className={`rounded-full border px-4 py-2 text-sm font-semibold transition ${t === tab ? "border-brand-800 bg-brand-800 text-white" : "border-gold-200 bg-white text-ink hover:bg-brand-50"}`}>
                  {t.label}
                </Link>
              ))}
            </nav>

            {tooShort && <EmptyState title="الكلمة قصيرة جداً">اكتب ثلاثة أحرف على الأقل.</EmptyState>}
            {search?.status === "busy" && <EmptyState title="البحث مزدحم الآن">انتظر دقيقة ثم أعد المحاولة، أو ابحث في منصة فقيه مباشرة.</EmptyState>}
            {search?.status === "error" && <EmptyState title="تعذّر الوصول إلى منصة فقيه">أعد المحاولة بعد قليل، أو افتح المنصة مباشرة من الزر أدناه.</EmptyState>}
            {search?.status === "ok" && (search.results.length
              ? <FaqiehResults results={search.results} transcripts={tab.type === "transcripts"} />
              : <EmptyState title="لم نعثر على نتائج">جرّب كلمة أخرى، أو اختر مجالاً آخر من الأعلى.</EmptyState>)}

            {search?.status === "ok" && (page > 1 || search.nextPage) && (
              <nav aria-label="ترقيم الصفحات" className="mt-10 flex items-center justify-center gap-3">
                {page > 1 && <Link href={href({ page: page - 1 })} prefetch={false} className={pageCls}><ChevronRight width={16} height={16} /> السابق</Link>}
                <span className="text-sm text-muted">صفحة {toArabicDigits(page)}</span>
                {search.nextPage && <Link href={href({ page: search.nextPage })} prefetch={false} className={pageCls}>التالي <ChevronLeft width={16} height={16} /></Link>}
              </nav>
            )}

            <div className="mt-12 flex flex-wrap justify-center gap-3">
              <Link href={buildHref("/search", { q })} prefetch={false} className="inline-flex items-center rounded-full bg-brand-800 px-6 py-3 font-semibold text-white transition hover:-translate-y-0.5 hover:bg-brand-700">
                ابحث عنها في كتب المكتبة
              </Link>
              <OpenFaqieh href={`${FAQIEH_URL}/ar/search/page`}>البحث المتقدم في فقيه</OpenFaqieh>
            </div>
          </>
        ) : (
          <>
            <div data-reveal className="mb-12">
              <h2 className="mb-4 font-display text-2xl font-bold text-brand-900">جرّب البحث عن</h2>
              <div className="flex flex-wrap gap-2">
                {EXAMPLES.map((e) => (
                  <Link key={e} href={href({ q: e })} prefetch={false} className="rounded-full border border-gold-200 bg-white px-5 py-2.5 font-semibold text-brand-800 transition hover:-translate-y-0.5 hover:border-gold-400 hover:bg-gold-100">{e}</Link>
                ))}
              </div>
            </div>
            <ol className="grid gap-4 md:grid-cols-3">
              {STEPS.map((s, i) => (
                <li key={s.title} data-reveal className="rounded-2xl border border-gold-200 bg-white p-6">
                  <span className="flex h-11 w-11 items-center justify-center rounded-full bg-brand-800 font-display text-xl font-bold text-gold-400">{toArabicDigits(i + 1)}</span>
                  <h3 className="mt-4 font-display text-xl font-bold text-brand-900">{s.title}</h3>
                  <p className="mt-2 leading-8 text-muted">{s.text}</p>
                </li>
              ))}
            </ol>
            <div data-reveal className="mt-12 rounded-3xl border border-gold-200 bg-beige p-8 text-center">
              <h2 className="font-display text-2xl font-bold text-brand-900">عن منصة فقيه</h2>
              <p className="mx-auto mb-6 mt-3 max-w-2xl leading-8 text-ink/90">
                منصة مستقلة مجانية تجمع دروس العلماء ومحاضراتهم مع نصوصها المفرّغة. التفريغ آلي وقد يقع فيه الخطأ، فارجع إلى الصوت قبل النقل.
              </p>
              <OpenFaqieh href={`${FAQIEH_URL}/ar`}>افتح منصة فقيه</OpenFaqieh>
            </div>
          </>
        )}
      </div>
    </>
  );
}
