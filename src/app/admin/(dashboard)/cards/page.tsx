import Link from "next/link";
import { SectionChips } from "@/components/admin/SectionChips";
import { CardEditor } from "@/components/admin/StudyEditor";
import { StudyRowActions } from "@/components/admin/StudyRowActions";
import { loadSections } from "@/lib/admin-sections";
import { formatNumber } from "@/lib/arabic";
import { requireAdminPage } from "@/lib/auth";
import { LEVELS, cardsTitle, cardsUrl, parseLevel } from "@/lib/learning";
import { shortSectionName } from "@/lib/learning-sections";
import { buildHref, str } from "@/lib/params";
import { CARD_SELECT } from "@/lib/queries";
import type { LearningCard } from "@/lib/types";

export const metadata = { title: "البطاقات التعليمية" };

export default async function AdminCards({ searchParams }: PageProps<"/admin/cards">) {
  const sp = await searchParams;
  const { db } = await requireAdminPage();
  const { subjects } = await loadSections(db);
  const section = subjects.find((c) => c.id === Number(str(sp, "section"))) ?? subjects[0];
  if (!section) return <p>لا توجد أقسام لطلب العلم.</p>;

  const level = parseLevel(str(sp, "level"));
  const listHref = buildHref("/admin/cards", { section: section.id, level: level ?? "" });
  const { data } = await db.from("learning_cards").select(CARD_SELECT).eq("category_id", section.id).order("sort_order").order("created_at").limit(1000);
  const all = (data as LearningCard[]) || [];
  const cards = level ? all.filter((c) => c.level === level) : all;
  const editing = cards.find((c) => c.id === str(sp, "edit"));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-3xl font-bold text-brand-900">{cardsTitle(section)} <span className="text-lg text-muted">({formatNumber(cards.length)})</span></h1>
        <Link href={cardsUrl(section.slug)} target="_blank" className="rounded-lg border border-gold-400 bg-white px-4 py-2 text-sm hover:bg-brand-50">عرض البطاقات ↗</Link>
      </div>
      <SectionChips label="القسم" items={subjects.map((c) => ({ key: c.id, label: shortSectionName(c.name), href: `/admin/cards?section=${c.id}`, active: c.id === section.id }))} />
      <SectionChips label="المستوى" items={[{ level: null, name: "الكل" }, ...LEVELS].map((l) => ({
        key: l.level ?? 0,
        label: `${l.name} (${formatNumber(l.level ? all.filter((c) => c.level === l.level).length : all.length)})`,
        href: buildHref("/admin/cards", { section: section.id, level: l.level ?? "" }),
        active: l.level === level,
      }))} />
      {editing && <p className="flex items-center gap-3 font-semibold text-brand-900">تعديل البطاقة <Link href={listHref} className="text-sm font-normal text-brand-700 hover:underline">إلغاء التعديل</Link></p>}
      <CardEditor key={editing?.id ?? `${section.id}-${level}`} categoryId={section.id} level={level} editing={editing} listHref={listHref} />
      <ol className="divide-y divide-gold-100 rounded-xl border border-gold-200 bg-white">
        {cards.map((c, i) => (
          <li key={c.id} className="flex flex-wrap items-start justify-between gap-3 px-4 py-4">
            <div className="min-w-60 flex-1">
              <p className="whitespace-pre-line font-semibold text-brand-900">{formatNumber(i + 1)}. {c.front}{!level && c.level && <span className="mr-2 text-xs font-normal text-gold-700">{LEVELS[c.level - 1].name}</span>}{!c.is_published && <span className="mr-2 text-xs font-normal text-muted">(مخفية)</span>}</p>
              <p className="mt-1 whitespace-pre-line text-sm text-muted">{c.back}</p>
            </div>
            <StudyRowActions kind="card" id={c.id} published={c.is_published} editHref={buildHref("/admin/cards", { section: section.id, level: level ?? "", edit: c.id })} />
          </li>
        ))}
        {!cards.length && <li className="px-4 py-10 text-center text-sm text-muted">لا توجد بطاقات في هذا القسم بعد</li>}
      </ol>
    </div>
  );
}
