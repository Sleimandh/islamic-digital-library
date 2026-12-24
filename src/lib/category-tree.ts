import type { Category } from "@/lib/types";

/** يرتّب التصنيفات شجرياً: كل تصنيف رئيسي يليه تصنيفاته الفرعية. */
export function categoryTree<T extends Pick<Category, "id" | "parent_id" | "sort_order">>(cats: T[]) {
  const byOrder = (a: T, b: T) => a.sort_order - b.sort_order;
  const roots = cats.filter((c) => !c.parent_id).sort(byOrder);
  return roots.map((root) => ({ ...root, children: cats.filter((c) => c.parent_id === root.id).sort(byOrder) }));
}

/** قائمة مسطّحة مرتبة شجرياً مع عمق كل عنصر، للقوائم المنسدلة. */
export function flatCategoryTree<T extends Pick<Category, "id" | "parent_id" | "sort_order">>(cats: T[]) {
  return categoryTree(cats).flatMap(({ children, ...root }) => [
    { ...(root as unknown as T), depth: 0 },
    ...children.map((c) => ({ ...c, depth: 1 })),
  ]);
}

/** مسار أيقونة التصنيف (تُولَّد عبر scripts/build-category-icons.mjs). */
export const CATEGORY_ICON_SLUGS = new Set([
  "fiqh", "usul-al-fiqh", "arabic-language", "tajweed", "hadith", "mustalah-al-hadith", "ulum-al-tafsir", "aqeedah", "seerah",
  "tafsir", "tazkiyah", "islamic-medicine", "history", "refuting-christians", "refuting-atheists", "refuting-sects", "misc",
  "refuting-ashairah", "refuting-sufis", "refuting-muslim-brotherhood", "refuting-ahbash", "refuting-rafidah",
  "refuting-druze", "refuting-nusayris", "refuting-takfiris", "refuting-tablighi",
  "refuting-hindus-buddhists", "refuting-sorcery", "learn-sharia", "jarh-wa-tadil",
]);

/** تصنيف «طلب العلم الشرعي»؛ أقسامه تعرض الكتب مع الشروح المرئية. */
export const LEARNING_SLUG = "learn-sharia";

/** أقسام طلب العلم تستخدم أيقونة العلم نفسه في المكتبة. */
const ICON_ALIASES: Record<string, string> = {
  "learn-aqeedah": "aqeedah", "learn-fiqh": "fiqh", "learn-usul-al-fiqh": "usul-al-fiqh", "learn-hadith": "hadith",
  "learn-mustalah": "mustalah-al-hadith", "learn-tafsir": "tafsir", "learn-ulum-al-quran": "ulum-al-tafsir",
  "learn-tajweed": "tajweed", "learn-arabic": "arabic-language", "learn-seerah": "seerah", "learn-tazkiyah": "tazkiyah",
};
export const categoryIconSlug = (slug: string) => ICON_ALIASES[slug] ?? slug;
export const categoryIconSrc = (slug: string) => {
  const icon = categoryIconSlug(slug);
  return `/icons/categories/${CATEGORY_ICON_SLUGS.has(icon) ? icon : "misc"}.svg`;
};
