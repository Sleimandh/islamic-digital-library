import { AuthorForm } from "@/components/admin/AuthorForm";
import { requireAdminPage } from "@/lib/auth";

export const metadata = { title: "إضافة مؤلف" };

export default async function NewAuthor() {
  await requireAdminPage();
  return (
    <div className="space-y-6">
      <h1 className="font-display text-3xl font-bold text-brand-900">إضافة مؤلف</h1>
      <AuthorForm />
    </div>
  );
}
