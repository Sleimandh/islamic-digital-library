import { BulkUploader } from "@/components/admin/BulkUploader";
import { requireAdminPage } from "@/lib/auth";
import type { Category } from "@/lib/types";

export const metadata = { title: "رفع جماعي" };

export default async function BulkPage() {
  const { db } = await requireAdminPage();
  const [cats, authors] = await Promise.all([
    db.from("categories").select("*").order("sort_order"),
    db.from("authors").select("id, name").order("name").limit(5000),
  ]);
  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl font-bold text-brand-900">رفع جماعي لملفات PDF</h1>
        <p className="mt-2 text-sm text-muted">تُرفع الملفات مباشرة إلى Cloudflare R2 (ثلاثة ملفات في وقت واحد) ويُنشأ لكل ملف سجل كتاب وصفحة خاصة به.</p>
      </div>
      <BulkUploader categories={(cats.data as Category[]) || []} authors={authors.data || []} />
    </div>
  );
}
