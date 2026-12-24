import "server-only";
import type { AdminSession } from "@/lib/auth";
import { LEARNING_SLUG, categoryTree } from "@/lib/category-tree";
import type { Category } from "@/lib/types";

/** كل التصنيفات، وأقسام «طلب العلم الشرعي» منها، للوحة التحكم. */
export async function loadSections(db: AdminSession["db"]) {
  const { data } = await db.from("categories").select("*").order("sort_order");
  const tree = categoryTree((data as Category[]) || []);
  const subjects = tree.find((c) => c.slug === LEARNING_SLUG)?.children ?? [];
  return { tree, subjects };
}
