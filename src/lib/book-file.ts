import "server-only";
import { getPublicClient } from "@/lib/supabase/public";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function getBookFile(id: string) {
  if (!UUID.test(id)) return null;
  const db = getPublicClient();
  if (!db) return null;
  const { data } = await db
    .from("books")
    .select("id, slug, title, file_key, file_name")
    .eq("id", id)
    .eq("is_published", true)
    .maybeSingle();
  if (!data?.file_key) return null;
  return data as { id: string; slug: string; title: string; file_key: string; file_name: string | null };
}

const BOT_UA = /bot|crawl|spider|slurp|facebookexternalhit|preview|fetch|curl|wget|python|headless/i;
export function isBot(ua: string | null) {
  return !ua || BOT_UA.test(ua);
}

/** اسم ملف التحميل: عنوان الكتاب بالعربية (مع إزالة الرموز غير المسموح بها). */
export function downloadFileName(title: string) {
  return `${title.replace(/[\\/:*?"<>|\n\r]+/g, " ").replace(/\s+/g, " ").trim().slice(0, 120) || "book"}.pdf`;
}
