import Link from "next/link";
import { BookLevels, type LevelRow } from "@/components/admin/BookLevels";
import { SectionChips } from "@/components/admin/SectionChips";
import { loadSections } from "@/lib/admin-sections";
import { requireAdminPage } from "@/lib/auth";
import { shortSectionName } from "@/lib/learning-sections";
import { str } from "@/lib/params";
import type { Level } from "@/lib/types";

export const metadata = { title: "مستويات الكتب" };

type BookRow = { id: string; title: string; is_published: boolean; author: { name: string } | null; book_categories: { category_id: number }[] };

export default async function AdminLevels({ searchParams }: PageProps<"/admin/levels">) {
  const { db } = await requireAdminPage();
  const { subjects } = await loadSections(db);
  const wanted = Number(str(await searchParams, "section"));
  const section = subjects.find((c) => c.id === wanted) ?? subjects[0];
  if (!section) return <p>لا توجد أقسام لطلب العلم.</p>;

  const [booksRes, levelsRes] = await Promise.all([
    db.from("books").select("id, title, is_published, author:authors(name), book_categories(category_id)").order("title").limit(5000),
    db.from("section_book_levels").select("book_id, level, sort_order").eq("category_id", section.id),
  ]);
  const levels = new Map(((levelsRes.data as { book_id: string; level: Level; sort_order: number }[]) || []).map((l) => [l.book_id, l]));
  const inside: LevelRow[] = [];
  const others: LevelRow[] = [];
  for (const b of (booksRes.data as unknown as BookRow[]) || []) {
    const isIn = b.book_categories.some((c) => c.category_id === section.id || c.category_id === section.library_category_id);
    const l = isIn ? levels.get(b.id) : undefined;
    (isIn ? inside : others).push({ id: b.id, title: b.title, author: b.author?.name ?? null, published: b.is_published, level: l?.level ?? null, order: l?.sort_order ?? 0 });
  }
  // الكتب المصنّفة أولاً كما يراها الزائر، ثم ما لم يُحدَّد مستواه
  inside.sort((a, b) => (a.level ?? 9) - (b.level ?? 9) || a.order - b.order || a.title.localeCompare(b.title, "ar"));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl font-bold text-brand-900">مستويات الكتب</h1>
        <p className="mt-1 text-sm leading-7 text-muted">
          وزّع كتب كل قسم من أقسام «طلب العلم الشرعي» على مستوياته الثلاثة. والشرح المرتبط بكتاب يظهر في مستوى كتابه تلقائياً، ويمكن تحديد مستواه من <Link href="/admin/videos" className="font-semibold text-brand-700 hover:underline">الشروح المرئية</Link>.
        </p>
      </div>
      <SectionChips label="القسم" items={subjects.map((c) => ({ key: c.id, label: shortSectionName(c.name), href: `/admin/levels?section=${c.id}`, active: c.id === section.id }))} />
      <BookLevels key={section.id} sectionId={section.id} books={inside} others={others} />
    </div>
  );
}
