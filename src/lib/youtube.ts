const VIDEO_ID = /^[A-Za-z0-9_-]{11}$/;
const PLAYLIST_ID = /^[A-Za-z0-9_-]{10,64}$/;
const HOSTS = new Set(["youtube.com", "youtube-nocookie.com", "youtu.be"]);

export const isYouTubeVideoId = (id: unknown): id is string => typeof id === "string" && VIDEO_ID.test(id);

export const PLAYLIST_UNREADABLE = "تعذّرت قراءة دروس القائمة من يوتيوب. تأكد أنها عامة أو غير مدرجة (وليست خاصة) ثم أعد المحاولة.";

export type YouTubeRef = { youtube_id: string | null; playlist_id: string | null };

/** يستخرج معرّف المقطع و/أو قائمة التشغيل من رابط يوتيوب (null إن لم يكن رابطاً صالحاً). */
export function parseYouTubeUrl(input: string): YouTubeRef | null {
  let url: URL;
  try {
    const raw = input.trim();
    url = new URL(/^https?:\/\//i.test(raw) ? raw : `https://${raw}`);
  } catch {
    return null;
  }
  const host = url.hostname.toLowerCase().replace(/^(www|m|music)\./, "");
  if (!HOSTS.has(host)) return null;

  const [first, second] = url.pathname.split("/").filter(Boolean);
  const video = host === "youtu.be" ? first
    : ["embed", "shorts", "live", "v"].includes(first) ? second
    : url.searchParams.get("v");
  const list = url.searchParams.get("list");
  const ref = {
    youtube_id: video && VIDEO_ID.test(video) && video !== "videoseries" ? video : null,
    // قوائم «Mix» التلقائية (RD…) وقوائم المستخدم الخاصة لا يمكن تضمينها
    playlist_id: list && PLAYLIST_ID.test(list) && !/^(RD|WL|LL)/.test(list) ? list : null,
  };
  return ref.youtube_id || ref.playlist_id ? ref : null;
}

export function youTubeWatchUrl({ youtube_id, playlist_id }: YouTubeRef): string {
  if (!youtube_id) return `https://www.youtube.com/playlist?list=${playlist_id}`;
  return `https://www.youtube.com/watch?v=${youtube_id}${playlist_id ? `&list=${playlist_id}` : ""}`;
}

export function youTubeEmbedUrl({ youtube_id, playlist_id }: YouTubeRef): string {
  const params = new URLSearchParams({ autoplay: "1", rel: "0" });
  if (playlist_id) params.set("list", playlist_id);
  return `https://www.youtube-nocookie.com/embed/${youtube_id ?? "videoseries"}?${params}`;
}

/** درس من سلسلة: يُتحكَّم به من الصفحة (enablejsapi) للانتقال إلى الدرس التالي. */
export function youTubeLessonEmbedUrl(id: string, origin: string): string {
  const params = new URLSearchParams({ autoplay: "1", rel: "0", playsinline: "1", enablejsapi: "1", origin });
  return `https://www.youtube-nocookie.com/embed/${id}?${params}`;
}
