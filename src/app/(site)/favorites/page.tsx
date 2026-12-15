import type { Metadata } from "next";
import { FavoritesList } from "@/components/FavoritesList";
import { PageHeader } from "@/components/ui";

export const metadata: Metadata = { title: "مفضلتي", robots: { index: false } };

export default function FavoritesPage() {
  return (
    <>
      <PageHeader title="مفضلتي" subtitle="الكتب التي حفظتها، محفوظة على هذا الجهاز فقط دون الحاجة إلى حساب." breadcrumbs={[{ href: "/favorites", label: "المفضلة" }]} />
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6"><FavoritesList /></div>
    </>
  );
}
