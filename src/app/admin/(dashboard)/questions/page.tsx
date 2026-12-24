import Link from "next/link";
import { SectionChips } from "@/components/admin/SectionChips";
import { QuestionEditor } from "@/components/admin/StudyEditor";
import { StudyRowActions } from "@/components/admin/StudyRowActions";
import { loadSections } from "@/lib/admin-sections";
import { formatNumber } from "@/lib/arabic";
import { requireAdminPage } from "@/lib/auth";
import { LEARNING_SLUG } from "@/lib/category-tree";
import { PLACEMENT_SIZE, parseLevel, testName, testUrl } from "@/lib/learning";
import { buildHref, str } from "@/lib/params";
import { QUESTION_SELECT } from "@/lib/queries";
import type { Category, QuizQuestion } from "@/lib/types";

export const metadata = { title: "أسئلة الاختبارات" };

type Count = { category_id: number; test: number; total: number; published: number };

export default async function AdminQuestions({ searchParams }: PageProps<"/admin/questions">) {
  const sp = await searchParams;
  const { db } = await requireAdminPage();
  const [{ tree, subjects }, countsRes] = await Promise.all([loadSections(db), db.from("quiz_counts").select("*")]);
  const counts = (countsRes.data as Count[]) || [];
  const countOf = (id: number, test: number) => counts.find((c) => c.category_id === id && c.test === test);
  const all: Category[] = tree.flatMap(({ children, ...c }) => [c, ...children]);
  const cat = all.find((c) => c.id === Number(str(sp, "category")));

  if (!cat) {
    const total = (id: number) => counts.filter((c) => c.category_id === id).reduce((n, c) => n + c.total, 0);
    const link = (c: Category) => (
      <Link key={c.id} href={`/admin/questions?category=${c.id}`} className="flex items-center justify-between gap-3 rounded-xl border border-gold-200 bg-white px-4 py-3 hover:border-gold-400">
        <span className="font-semibold text-brand-900">{c.name}</span>
        <span className="shrink-0 text-xs text-muted">{total(c.id) ? `عدد الأسئلة: ${formatNumber(total(c.id))}` : "لا أسئلة بعد"}</span>
      </Link>
    );
    const grid = "grid gap-2 sm:grid-cols-2 xl:grid-cols-3";
    return (
      <div className="space-y-8">
        <div>
          <h1 className="font-display text-3xl font-bold text-brand-900">أسئلة الاختبارات</h1>
          <p className="mt-1 text-sm text-muted">اختر القسم لإضافة أسئلة «اختبر معلوماتك» فيه.</p>
        </div>
        <section>
          <h2 className="mb-1 font-display text-xl font-bold text-brand-900">أقسام طلب العلم الشرعي</h2>
          <p className="mb-3 text-sm text-muted">لكل قسم أربعة اختبارات: التمهيدي ({formatNumber(PLACEMENT_SIZE)} سؤالاً) وثلاثة للمستويات.</p>
          <div className={grid}>{subjects.map(link)}</div>
        </section>
        <section>
          <h2 className="mb-3 font-display text-xl font-bold text-brand-900">تصنيفات المكتبة</h2>
          <div className={grid}>{tree.map((c) => link(c))}</div>
        </section>
        {tree.filter((c) => c.children.length && c.slug !== LEARNING_SLUG).map((c) => (
          <section key={c.id}>
            <h2 className="mb-3 font-display text-xl font-bold text-brand-900">أقسام «{c.name}»</h2>
            <div className={grid}>{c.children.map(link)}</div>
          </section>
        ))}
      </div>
    );
  }

  const isSubject = subjects.some((c) => c.id === cat.id);
  const test = isSubject ? parseLevel(str(sp, "test")) ?? 0 : 0;
  const listHref = buildHref("/admin/questions", { category: cat.id, test: test || undefined });
  const { data } = await db.from("quiz_questions").select(QUESTION_SELECT).eq("category_id", cat.id).eq("test", test).order("sort_order").order("created_at").limit(1000);
  const questions = (data as QuizQuestion[]) || [];
  const editing = questions.find((q) => q.id === str(sp, "edit"));
  const published = countOf(cat.id, test)?.published ?? 0;

  return (
    <div className="space-y-6">
      <div>
        <Link href="/admin/questions" className="text-sm font-semibold text-brand-700 hover:underline">‹ كل الأقسام</Link>
        <div className="mt-1 flex flex-wrap items-center justify-between gap-3">
          <h1 className="font-display text-3xl font-bold text-brand-900">أسئلة: {cat.name}</h1>
          <Link href={testUrl(cat.slug, isSubject ? test : undefined)} target="_blank" className="rounded-lg border border-gold-400 bg-white px-4 py-2 text-sm hover:bg-brand-50">عرض الاختبار ↗</Link>
        </div>
      </div>
      {isSubject && (
        <SectionChips label="الاختبار" items={[0, 1, 2, 3].map((t) => ({
          key: t, active: t === test, href: buildHref("/admin/questions", { category: cat.id, test: t || undefined }),
          label: `${testName(t)} (${formatNumber(countOf(cat.id, t)?.total ?? 0)})`,
        }))} />
      )}
      {isSubject && test === 0 && (
        <p className={`rounded-xl border p-4 text-sm leading-7 ${published >= PLACEMENT_SIZE ? "border-brand-100 bg-brand-50 text-brand-800" : "border-gold-400 bg-gold-100"}`}>
          {published >= PLACEMENT_SIZE
            ? `الاختبار التمهيدي ظاهر للزوار.${published > PLACEMENT_SIZE ? ` الأسئلة المنشورة ${formatNumber(published)}، ويُختار منها ${formatNumber(PLACEMENT_SIZE)} عشوائياً في كل محاولة.` : ""}`
            : `الأسئلة المنشورة ${formatNumber(published)} من ${formatNumber(PLACEMENT_SIZE)}. يظهر الاختبار التمهيدي للزوار عند اكتمالها.`}
        </p>
      )}
      {editing && <p className="flex items-center gap-3 font-semibold text-brand-900">تعديل السؤال <Link href={listHref} className="text-sm font-normal text-brand-700 hover:underline">إلغاء التعديل</Link></p>}
      <QuestionEditor key={editing?.id ?? `${cat.id}-${test}`} categoryId={cat.id} test={test} editing={editing} listHref={listHref} />
      <ol className="divide-y divide-gold-100 rounded-xl border border-gold-200 bg-white">
        {questions.map((q, i) => (
          <li key={q.id} className="flex flex-wrap items-start justify-between gap-3 px-4 py-4">
            <div className="min-w-60 flex-1">
              <p className="whitespace-pre-line font-semibold text-brand-900">{formatNumber(i + 1)}. {q.question}{!q.is_published && <span className="mr-2 text-xs font-normal text-muted">(مخفي)</span>}</p>
              <ul className="mt-1.5 space-y-0.5 text-sm">
                {q.options.map((o, k) => <li key={k} className={k === q.correct_index ? "font-semibold text-brand-700" : "text-muted"}>{k === q.correct_index ? "✓" : "○"} {o}</li>)}
              </ul>
            </div>
            <StudyRowActions kind="question" id={q.id} published={q.is_published} editHref={buildHref("/admin/questions", { category: cat.id, test: test || undefined, edit: q.id })} />
          </li>
        ))}
        {!questions.length && <li className="px-4 py-10 text-center text-sm text-muted">لا توجد أسئلة في هذا الاختبار بعد</li>}
      </ol>
    </div>
  );
}
