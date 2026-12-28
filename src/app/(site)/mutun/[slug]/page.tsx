import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { MatnReader } from "@/components/mutun/MatnReader";
import { PageHeader } from "@/components/ui";
import { getMatn, matnUrl, MUTUN, MUTUN_NAME, MUTUN_PATH } from "@/lib/mutun";
import { getMatnText } from "@/lib/mutun-text";

export const dynamicParams = false;
export const generateStaticParams = () => MUTUN.map((m) => ({ slug: m.slug }));

export async function generateMetadata({ params }: PageProps<"/mutun/[slug]">): Promise<Metadata> {
  const matn = getMatn((await params).slug);
  if (!matn) return {};
  return {
    title: `حفظ ${matn.title}`,
    description: `استمع إلى ${matn.title} (${matn.author}) مع تظليل كل كلمة حين تُقرأ، وسمّع حفظك واعرف مواضع الخطأ.`,
    alternates: { canonical: matnUrl(matn.slug) },
  };
}

export default async function MatnPage({ params }: PageProps<"/mutun/[slug]">) {
  const matn = getMatn((await params).slug);
  const text = matn && getMatnText(matn.slug);
  if (!matn || !text) notFound();
  const others = MUTUN.filter((m) => m !== matn);

  return (
    <>
      <PageHeader title={matn.title} subtitle={`${matn.author} · ${matn.subject}`} breadcrumbs={[{ href: MUTUN_PATH, label: MUTUN_NAME }, { href: matnUrl(matn.slug), label: matn.title }]} />
      <div className="mx-auto max-w-5xl px-3 pb-44 pt-8 sm:px-6">
        <MatnReader matn={matn} text={text} />

        <aside className="mt-14 rounded-3xl border border-gold-200 bg-beige p-6 leading-8 text-ink/90 sm:p-8">
          <h2 className="font-display text-2xl font-bold text-brand-900">عن النص والتسجيل</h2>
          <p className="mt-3">
            القارئ {matn.reader}. يُبثّ التسجيل من موقع الشيخ عبد المحسن القاسم مباشرة، والنص منقول من طبعته «متون طالب العلم» التي قُرئ منها.
            عناوين المقاطع للتيسير، وليس كلها من أصل المتن. إن وجدت خطأ في النص أو في توقيت الكلمات <Link href="/suggest" className="font-semibold text-brand-700 underline">فأخبرنا</Link>.
          </p>
          <a href={matn.page} target="_blank" rel="noopener noreferrer" className="mt-3 inline-block font-bold text-brand-700 hover:text-gold-700">صفحة التسجيل في موقع الشيخ ↗</a>
        </aside>

        <nav aria-label="متون أخرى" className="mt-8 flex flex-wrap gap-2.5">
          {others.map((m) => (
            <Link key={m.slug} href={matnUrl(m.slug)} className="rounded-full border border-gold-200 bg-white px-5 py-2.5 font-display text-lg font-bold text-brand-800 transition hover:-translate-y-0.5 hover:border-gold-400 hover:bg-gold-100">{m.title}</Link>
          ))}
        </nav>
      </div>
    </>
  );
}
