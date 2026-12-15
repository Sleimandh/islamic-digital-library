import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/ui";
import { SITE_NAME } from "@/lib/env";

export const metadata: Metadata = {
  title: "من نحن",
  description: `تعرّف على ${SITE_NAME}: رسالتها وأهدافها ومنهجها في اختيار الكتب.`,
  alternates: { canonical: "/about" },
};

export default function AboutPage() {
  return (
    <>
      <PageHeader title="من نحن" breadcrumbs={[{ href: "/about", label: "من نحن" }]} />
      <div className="prose-ar mx-auto max-w-3xl px-4 py-12 text-lg text-ink/90 sm:px-6">
        <p>
          {SITE_NAME} مكتبة إلكترونية مجانية تُعنى بنشر كتب العلوم الشرعية واللغة العربية، وتيسير الوصول إليها لطلاب العلم والباحثين
          والقرّاء في كل مكان، دون اشتراط تسجيل أو اشتراك.
        </p>
        <h2 className="mb-3 mt-10 font-display text-2xl font-bold text-brand-900">رسالتنا</h2>
        <p>
          نسعى إلى بناء مرجع رقمي موثوق ومنظّم، يجمع أمهات الكتب والمتون والشروح في الفقه وأصوله، والحديث وعلومه، والعقيدة،
          والتفسير وعلومه، والسيرة النبوية، والتزكية، والتاريخ، وكتب الرد على المخالفين، مع تصنيف دقيق وبحث عربي ذكي.
        </p>
        <h2 className="mb-3 mt-10 font-display text-2xl font-bold text-brand-900">ما الذي نقدّمه</h2>
        <ul className="list-disc space-y-2 pr-6">
          <li>تحميل مجاني ومباشر للكتب بصيغة PDF.</li>
          <li>قراءة الكتب أونلاين دون الحاجة إلى برامج إضافية.</li>
          <li>بحث يتجاوز التشكيل واختلاف كتابة الهمزات.</li>
          <li>دليل للمؤلفين يتضمن تراجمهم وكتبهم.</li>
          <li>قائمة مفضلة تُحفظ على جهازك دون تسجيل.</li>
        </ul>
        <h2 className="mb-3 mt-10 font-display text-2xl font-bold text-brand-900">حقوق الملكية</h2>
        <p>
          نحرص على نشر الكتب المتاحة للنشر العام أو المأذون بنشرها. إن كنت صاحب حق في أي كتاب وترغب في إزالته،
          فنرجو <Link href="/contact" className="font-semibold text-brand-700 hover:underline">مراسلتنا</Link> وسنتعامل مع طلبك فوراً.
        </p>
      </div>
    </>
  );
}
