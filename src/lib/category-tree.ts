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
  "refuting-hindus-buddhists", "refuting-sorcery",
]);
export const categoryIconSrc = (slug: string) => `/icons/categories/${CATEGORY_ICON_SLUGS.has(slug) ? slug : "misc"}.svg`;
