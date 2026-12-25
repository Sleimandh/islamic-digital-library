import "server-only";
import { isYouTubeVideoId } from "@/lib/youtube";
import type { PlaylistItem } from "@/lib/types";

export const MAX_PLAYLIST_ITEMS = 500;
const CONCURRENCY = 12;

/**
 * عنوان المقطع من خدمة oEmbed الرسمية.
 * null: المقطع محذوف أو خاص أو ممنوع تضمينه. ونص فارغ: تعذّر الاتصال فلا يُحذف الدرس.
 */
async function videoTitle(id: string): Promise<string | null> {
  const watch = encodeURIComponent(`https://www.youtube.com/watch?v=${id}`);
  try {
    const res = await fetch(`https://www.youtube.com/oembed?format=json&url=${watch}`, { signal: AbortSignal.timeout(5000), cache: "no-store" });
    if ([400, 401, 403, 404].includes(res.status)) return null;
    if (!res.ok) return "";
    const { title } = (await res.json()) as { title?: unknown };
    return typeof title === "string" ? title.trim().slice(0, 300) : "";
  } catch {
    return "";
  }
}

/** دروس القائمة مع عناوينها، دون المقاطع التي لا يمكن تشغيلها في الموقع. */
export async function fetchPlaylistItems(rawIds: unknown): Promise<PlaylistItem[]> {
  const ids = [...new Set((Array.isArray(rawIds) ? rawIds : []).filter(isYouTubeVideoId))].slice(0, MAX_PLAYLIST_ITEMS);
  const titles: (string | null)[] = new Array(ids.length).fill("");
  let next = 0;
  await Promise.all(Array.from({ length: CONCURRENCY }, async () => {
    while (next < ids.length) {
      const i = next++;
      titles[i] = await videoTitle(ids[i]);
    }
  }));
  const items = ids.flatMap((id, i) => (titles[i] === null ? [] : [{ id, title: titles[i] }]));
  // إن رُفضت المقاطع كلها فالأرجح أن الخدمة نفسها ترفض الطلب، فتُحفظ الدروس دون عناوين
  return items.length ? items : ids.map((id) => ({ id, title: "" }));
}
