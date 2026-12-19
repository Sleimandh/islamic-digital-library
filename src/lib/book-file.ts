import "server-only";
import { getPublicClient } from "@/lib/supabase/public";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export type BookFile = { id: string; slug: string; title: string; file_key: string; file_name: string | null; volume: number | null };

/** رقم المجلد من رابط مثل ?v=3 (أو null). */
export function parseVolume(v: string | null): number | null {
  const n = Number(v);
  return v && Number.isInteger(n) && n > 0 && n < 10000 ? n : null;
}

/**
 * ملف الكتاب المطلوب: ملف الكتاب الواحد، أو مجلد معيّن من كتاب متعدد المجلدات.
 * بدون رقم مجلد لكتاب متعدد المجلدات يُعاد المجلد الأول.
 */
export async function getBookFile(id: string, volume: number | null = null): Promise<BookFile | null> {
  if (!UUID.test(id)) return null;
  const db = getPublicClient();
  if (!db) return null;
  const { data } = await db
    .from("books")
    .select("id, slug, title, file_key, file_name, book_volumes(volume_number, file_key, file_name)")
    .eq("id", id)
    .eq("is_published", true)
    .maybeSingle();
  if (!data) return null;
  const volumes = ((data.book_volumes as { volume_number: number; file_key: string; file_name: string | null }[]) || [])
    .sort((a, b) => a.volume_number - b.volume_number);
  const base = { id: data.id as string, slug: data.slug as string, title: data.title as string };
  if (volumes.length && (volume !== null || !data.file_key)) {
    const v = volume === null ? volumes[0] : volumes.find((x) => x.volume_number === volume);
    if (!v) return null;
    return { ...base, file_key: v.file_key, file_name: v.file_name, volume: v.volume_number };
  }
  if (volume !== null || !data.file_key) return null;
  return { ...base, file_key: data.file_key as string, file_name: data.file_name as string | null, volume: null };
}

const BOT_UA = /bot|crawl|spider|slurp|facebookexternalhit|preview|fetch|curl|wget|python|headless/i;
export function isBot(ua: string | null) {
  return !ua || BOT_UA.test(ua);
}

/** اسم ملف التحميل: عنوان الكتاب بالعربية (مع إزالة الرموز غير المسموح بها)، ورقم المجلد إن وُجد. */
export function downloadFileName(title: string, volume: number | null = null) {
  const clean = title.replace(/[\\/:*?"<>|\n\r]+/g, " ").replace(/\s+/g, " ").trim().slice(0, 120) || "book";
  return `${clean}${volume ? ` - المجلد ${volume}` : ""}.pdf`;
}
