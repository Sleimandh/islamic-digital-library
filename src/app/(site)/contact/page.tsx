import type { Metadata } from "next";
import Link from "next/link";
import { SuggestionForm } from "@/components/SuggestionForm";
import { PageHeader } from "@/components/ui";
import { SITE_NAME } from "@/lib/env";

export const metadata: Metadata = {
  title: "تواصل معنا",
  description: `راسل فريق ${SITE_NAME} بالاقتراحات أو طلبات الكتب أو البلاغات.`,
  alternates: { canonical: "/contact" },
};

export default function ContactPage() {
  return (
    <>
      <PageHeader title="تواصل معنا" subtitle="يسعدنا تلقي اقتراحاتكم وطلبات الكتب والبلاغات عن أي خطأ." breadcrumbs={[{ href: "/contact", label: "تواصل معنا" }]} />
      <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
        <p className="mb-6 text-center text-muted">
          لاقتراح كتاب أو مؤلف أو الإبلاغ عن خطأ يمكنك أيضاً استخدام <Link href="/suggest" className="font-semibold text-brand-700 hover:underline">صفحة الاقتراحات</Link>.
        </p>
        <div className="rounded-3xl border border-gold-200 bg-white p-6 sm:p-10"><SuggestionForm defaultKind="other" /></div>
      </div>
    </>
  );
}
