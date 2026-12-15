import type { Metadata } from "next";
import { CategoryGrid } from "@/components/CategoryGrid";
import { PageHeader } from "@/components/ui";
import { getCategories, getCategoryCounts, getLibraryStats } from "@/lib/queries";

export const revalidate = 300;
export const metadata: Metadata = {
  title: "تصنيفات الكتب",
  description: "تصفح الكتب الإسلامية حسب التصنيف: فقه، أصول فقه، حديث، عقيدة، تفسير، سيرة، لغة عربية، تجويد وغيرها.",
  alternates: { canonical: "/categories" },
};

export default async function CategoriesPage() {
  const [categories, counts, stats] = await Promise.all([getCategories(), getCategoryCounts(), getLibraryStats()]);
  return (
    <>
      <PageHeader title="تصنيفات المكتبة" subtitle="أبواب العلم مرتبةً لتيسير الوصول إلى الكتب" breadcrumbs={[{ href: "/categories", label: "التصنيفات" }]} />
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
        <CategoryGrid categories={categories} counts={counts} authorCount={stats.authors} />
      </div>
    </>
  );
}
