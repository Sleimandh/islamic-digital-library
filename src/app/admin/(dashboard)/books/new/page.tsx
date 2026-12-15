import { BookForm } from "@/components/admin/BookForm";
import { requireAdminPage } from "@/lib/auth";
import type { Category } from "@/lib/types";

export const metadata = { title: "إضافة كتاب" };

export default async function NewBook() {
  const { db } = await requireAdminPage();
  const [cats, authors] = await Promise.all([
    db.from("categories").select("*").order("sort_order"),
    db.from("authors").select("id, name").order("name").limit(5000),
  ]);
  return (
    <div className="space-y-6">
      <h1 className="font-display text-3xl font-bold text-brand-900">إضافة كتاب جديد</h1>
      <BookForm categories={(cats.data as Category[]) || []} authors={authors.data || []} />
    </div>
  );
}
