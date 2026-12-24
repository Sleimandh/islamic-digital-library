import "server-only";
import { FAQIEH_URL, type FaqiehTab } from "@/lib/faqieh-tabs";

/**
 * البحث في منصة «فقيه» عبر واجهتها البرمجية العامة (قراءة فقط، بلا مفتاح): https://faqieh.com/api
 * الحد المسموح ٦٠ بحثاً في الدقيقة لكل عنوان IP، لذلك تُحفظ النتائج ساعة ولا تُجلب الروابط مسبقاً.
 */
const API = `${FAQIEH_URL}/api/v1/search`;
export const FAQIEH_MIN_QUERY = 3;
export const FAQIEH_MAX_QUERY = 200;

type Named = { name?: string | null };
type TranscriptHit = {
  id: number; url: string; content?: string | null; highlighted_content?: string | null;
  formatted_timestamp?: string | null; medium_title: string;
};
type MediumHit = {
  id: number; title?: string | null; url?: string | null; duration_label?: string | null;
  thumbnail_urls?: Record<string, string> | null; speakers?: Named[] | null; channels?: Named[] | null;
};
type PlaylistHit = {
  id: number; title?: string | null; url?: string | null; media_count?: number | null; category_label?: string | null;
  thumbnail_urls?: Record<string, string> | null; speakers?: Named[] | null; channels?: Named[] | null;
};

export type FaqiehResult = {
  id: number;
  url: string;
  title: string;
  /** نص المقطع وقد وُسمت كلمات البحث فيه (للتفريغات فقط). */
  excerpt?: { text: string; hit: boolean }[];
  timestamp?: string;
  by?: string;
  detail?: string;
  mediaCount?: number;
  thumbnail?: string;
};

export type FaqiehSearch =
  | { status: "ok"; results: FaqiehResult[]; nextPage: number | null }
  | { status: "busy" | "error" };

const ENTITIES: Record<string, string> = { "&amp;": "&", "&lt;": "<", "&gt;": ">", "&quot;": '"', "&#39;": "'" };
const plain = (s: string) => s.replace(/<[^>]*>/g, "").replace(/&(?:amp|lt|gt|quot|#39);/g, (e) => ENTITIES[e]);

/** يحوّل النص الموسوم بـ<mark> إلى أجزاء تُعرض نصاً، فلا يُحقن HTML خارجي في الصفحة. */
function parseMarks(html: string) {
  return html
    .split(/(<mark[^>]*>[\s\S]*?<\/mark>)/)
    .map((part) => ({ text: plain(part), hit: part.startsWith("<mark") }))
    .filter((part) => part.text);
}

/** لا نقبل من الخارج إلا روابط https كاملة. */
const https = (url?: string | null) => (url?.startsWith("https://") ? url : undefined);
const thumb = (urls?: Record<string, string> | null) =>
  https(urls?.medium) ?? https(urls?.high) ?? Object.values(urls ?? {}).map(https).find(Boolean);
const names = (hit: { speakers?: Named[] | null; channels?: Named[] | null }) =>
  (hit.speakers?.length ? hit.speakers : hit.channels ?? []).map((n) => n.name).filter(Boolean).slice(0, 2).join("، ") || undefined;

function toResult(type: FaqiehTab["type"], hit: unknown): FaqiehResult | null {
  if (type === "transcripts") {
    const h = hit as TranscriptHit;
    const url = https(h.url);
    return url ? { id: h.id, url, title: h.medium_title, excerpt: parseMarks(h.highlighted_content || h.content || ""), timestamp: h.formatted_timestamp || undefined } : null;
  }
  const h = hit as MediumHit & PlaylistHit;
  const url = https(h.url);
  if (!url || !h.title) return null;
  return {
    id: h.id, url, title: h.title, by: names(h), thumbnail: thumb(h.thumbnail_urls),
    detail: (type === "media" ? h.duration_label : h.category_label) || undefined,
    mediaCount: h.media_count ?? undefined,
  };
}

export async function searchFaqieh(q: string, tab: FaqiehTab, page: number): Promise<FaqiehSearch> {
  const params = new URLSearchParams({ q, types: tab.type, page: String(page), locale: "ar" });
  if (tab.kind) params.append("kinds[]", tab.kind);
  try {
    const res = await fetch(`${API}?${params}`, {
      headers: { Accept: "application/json" },
      next: { revalidate: 3600 },
      signal: AbortSignal.timeout(12_000),
    });
    if (res.status === 429) return { status: "busy" };
    if (!res.ok) {
      console.error(`[faqieh] HTTP ${res.status}`);
      return { status: "error" };
    }
    const body = (await res.json()) as { data?: Record<string, { results?: unknown[]; next_page?: number | null }> };
    const section = body.data?.[tab.type];
    return {
      status: "ok",
      results: (section?.results ?? []).map((hit) => toResult(tab.type, hit)).filter((r) => r !== null),
      nextPage: section?.next_page ?? null,
    };
  } catch (error) {
    console.error("[faqieh]", error);
    return { status: "error" };
  }
}
