import type { Metadata } from "next";
import { CategoryGrid } from "@/components/CategoryGrid";
import { LearningFeature } from "@/components/LearningFeature";
import { MutunFeature } from "@/components/MutunFeature";
import { PageHeader } from "@/components/ui";
import { LEARNING_SLUG } from "@/lib/category-tree";
import { getCategories, getCategoryCounts, getLibraryStats, getSubcategories } from "@/lib/queries";

export const revalidate = 300;
export const metadata: Metadata = {
  title: "تصنيفات الكتب",
  description: "تصفح الكتب الإسلامية حسب التصنيف: فقه، أصول فقه، حديث، عقيدة، تفسير، سيرة، لغة عربية، تجويد وغيرها.",
  alternates: { canonical: "/categories" },
};

export default async function CategoriesPage() {
  const [categories, counts, stats] = await Promise.all([getCategories(), getCategoryCounts(), getLibraryStats()]);
  const learning = categories.find((c) => c.slug === LEARNING_SLUG);
  const learningSections = learning ? await getSubcategories(learning.id) : [];
  return (
    <>
      <PageHeader title="تصنيفات المكتبة" subtitle="أبواب العلم مرتبةً لتيسير الوصول إلى الكتب" breadcrumbs={[{ href: "/categories", label: "التصنيفات" }]} />
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
        <div className="mb-8 sm:mb-12"><MutunFeature /></div>
        {learning && <div className="mb-14"><LearningFeature category={learning} sections={learningSections} counts={counts} /></div>}
        <CategoryGrid categories={categories.filter((c) => c.slug !== LEARNING_SLUG)} counts={counts} authorCount={stats.authors} />
      </div>
    </>
  );
}
