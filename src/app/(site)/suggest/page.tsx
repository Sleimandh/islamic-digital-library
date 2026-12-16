import type { Metadata } from "next";
import { SuggestionForm } from "@/components/SuggestionForm";
import { PageHeader } from "@/components/ui";
import { SITE_NAME } from "@/lib/env";
import { str } from "@/lib/params";
import { isSuggestionKind } from "@/lib/suggestions";

export const metadata: Metadata = {
  title: "شاركنا اقتراحك",
  description: `اقترح كتاباً أو مؤلفاً لإضافته إلى ${SITE_NAME}، أو شاركنا فكرة لتحسين الموقع، أو أبلغنا عن خطأ.`,
  alternates: { canonical: "/suggest" },
};

export default async function SuggestPage({ searchParams }: PageProps<"/suggest">) {
  const sp = await searchParams;
  const type = str(sp, "type");
  const book = str(sp, "book").slice(0, 200);
  const from = str(sp, "from");
  return (
    <>
      <PageHeader
        title="شاركنا اقتراحك"
        subtitle="اقترح كتاباً أو مؤلفاً نضيفه، أو فكرة لتحسين الموقع، أو أبلغنا عن خطأ وجدته."
        breadcrumbs={[{ href: "/suggest", label: "اقتراحات" }]}
      />
      <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
        <div className="rounded-3xl border border-gold-200 bg-white p-6 sm:p-10">
          <SuggestionForm
            defaultKind={isSuggestionKind(type) ? type : "book"}
            defaultSubject={book ? `بخصوص كتاب: ${book}` : ""}
            pageUrl={from.startsWith("/") ? from : ""}
          />
        </div>
      </div>
    </>
  );
}
