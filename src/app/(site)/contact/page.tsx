import type { Metadata } from "next";
import { PageHeader } from "@/components/ui";
import { ContactForm } from "./ContactForm";

export const metadata: Metadata = {
  title: "تواصل معنا",
  description: "راسل فريق المكتبة الإسلامية الرقمية بالاقتراحات أو طلبات الكتب أو البلاغات.",
  alternates: { canonical: "/contact" },
};

export default function ContactPage() {
  return (
    <>
      <PageHeader title="تواصل معنا" subtitle="يسعدنا تلقي اقتراحاتكم وطلبات الكتب والبلاغات عن أي خطأ." breadcrumbs={[{ href: "/contact", label: "تواصل معنا" }]} />
      <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
        <div className="rounded-3xl border border-gold-200 bg-white p-6 sm:p-10"><ContactForm /></div>
      </div>
    </>
  );
}
