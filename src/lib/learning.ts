import { shortSectionName } from "@/lib/learning-sections";
import type { Category, Level } from "@/lib/types";

/** مستويات أقسام «طلب العلم الشرعي». */
export const LEVELS: { level: Level; name: string; label: string; description: string }[] = [
  { level: 1, name: "المستوى الأول", label: "المبتدئ", description: "المداخل والمتون المختصرة لمن يبدأ دراسة هذا العلم." },
  { level: 2, name: "المستوى الثاني", label: "المتوسط", description: "كتب وشروح أوسع لمن أتقن المبادئ." },
  { level: 3, name: "المستوى الثالث", label: "المتقدم", description: "الكتب الموسّعة والمسائل الدقيقة لمن تمكّن من العلم." },
];

export const parseLevel = (v: unknown): Level | null => {
  const n = Number(v);
  return n === 1 || n === 2 || n === 3 ? n : null;
};

/** عدد أسئلة الاختبار التمهيدي؛ لا يُفتح للزوار قبل اكتماله. */
export const PLACEMENT_SIZE = 20;

/** حجم الجزء الواحد: ما زاد عليه من أسئلة المستوى أو بطاقاته يُقسم أجزاءً متقاربة، بترتيب المشرف. */
export const PART_SIZE = 30;

export function splitParts<T>(list: T[]): T[][] {
  const n = Math.max(1, Math.ceil(list.length / PART_SIZE));
  const base = Math.floor(list.length / n);
  const extra = list.length % n;
  const start = (i: number) => i * base + Math.min(i, extra);
  return Array.from({ length: n }, (_, i) => list.slice(start(i), start(i + 1)));
}

/** أسماء اختبارات القسم بحسب عمود test. */
export const testName = (test: number) => (test === 0 ? "الاختبار التمهيدي" : `اختبار ${LEVELS[test - 1].name}`);

/** المستوى المقترح بعد الاختبار التمهيدي: أقل من ٤٠٪ الأول، وأقل من ٧٥٪ الثاني، وما فوقه الثالث. */
export function recommendedLevel(correct: number, total: number): Level {
  const ratio = correct / total;
  return ratio < 0.4 ? 1 : ratio < 0.75 ? 2 : 3;
}

/** «بطاقات الفقه التعليمية». */
export const cardsTitle = (cat: Pick<Category, "name">) => `بطاقات ${shortSectionName(cat.name)} التعليمية`;

export const levelUrl = (slug: string, level: number) => `/categories/${slug}/levels/${level}`;
export const cardsUrl = (slug: string) => `/categories/${slug}/cards`;
/** بلا رقم: صفحة الاختبار (أو قائمة الاختبارات في أقسام التعلّم). */
export const testUrl = (slug: string, test?: number) =>
  `/categories/${slug}/test${test === undefined ? "" : test === 0 ? "/placement" : `/${test}`}`;
