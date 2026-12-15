import { notFound } from "next/navigation";
import { AuthorForm } from "@/components/admin/AuthorForm";
import { requireAdminPage } from "@/lib/auth";
import type { Author } from "@/lib/types";

export const metadata = { title: "تعديل مؤلف" };

export default async function EditAuthor({ params }: PageProps<"/admin/authors/[id]">) {
  const { id } = await params;
  const { db } = await requireAdminPage();
  const { data } = await db.from("authors").select("*").eq("id", id).maybeSingle();
  if (!data) notFound();
  const author = data as Author;
  return (
    <div className="space-y-6">
      <h1 className="font-display text-3xl font-bold text-brand-900">تعديل: {author.name}</h1>
      <AuthorForm key={(data as { updated_at: string }).updated_at} author={author} />
    </div>
  );
}
