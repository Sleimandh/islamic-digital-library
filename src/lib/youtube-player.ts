/** مشغّل يوتيوب الرسمي (IFrame Player API) في المتصفح: لا يحتاج مفتاحاً. */
export const YOUTUBE_EMBED_HOST = "https://www.youtube-nocookie.com";

export type YTPlayer = {
  loadVideoById(id: string): void;
  getPlaylist(): string[] | null | undefined;
  destroy(): void;
};
type YTEvent = { target: YTPlayer; data: number };
type YTOptions = {
  host?: string;
  width?: number;
  height?: number;
  playerVars?: Record<string, string | number>;
  events?: { onReady?: (e: YTEvent) => void; onStateChange?: (e: YTEvent) => void; onError?: (e: YTEvent) => void };
};
type YTApi = { Player: new (el: HTMLElement, options: YTOptions) => YTPlayer };

declare global {
  interface Window {
    YT?: Partial<YTApi>;
    onYouTubeIframeAPIReady?: () => void;
  }
}

export const YT_ENDED = 0;

let loading: Promise<YTApi> | null = null;

export function loadYouTubeApi(): Promise<YTApi> {
  if (window.YT?.Player) return Promise.resolve(window.YT as YTApi);
  loading ??= new Promise<YTApi>((resolve, reject) => {
    window.onYouTubeIframeAPIReady = () => resolve(window.YT as YTApi);
    const script = document.createElement("script");
    script.src = "https://www.youtube.com/iframe_api";
    script.async = true;
    script.onerror = () => {
      script.remove();
      loading = null; // تُعاد المحاولة في المرة التالية
      reject(new Error("youtube api"));
    };
    document.head.append(script);
  });
  return loading;
}

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** معرّفات مقاطع قائمة التشغيل بترتيبها، تُقرأ من مشغّل مخفي. تعيد قائمة فارغة إن تعذّرت القراءة. */
export async function readPlaylistIds(playlistId: string, timeout = 15000): Promise<string[]> {
  const deadline = Date.now() + timeout;
  const api = await Promise.race([loadYouTubeApi().catch(() => null), wait(timeout).then(() => null)]);
  if (!api) return [];

  const holder = document.createElement("div");
  holder.style.cssText = "position:fixed;inset:0 auto auto 0;opacity:0;pointer-events:none;z-index:-1";
  holder.setAttribute("aria-hidden", "true");
  const target = document.createElement("div");
  holder.append(target);
  document.body.append(holder);
  let player: YTPlayer | undefined;
  try {
    let ready = false;
    player = new api.Player(target, {
      host: YOUTUBE_EMBED_HOST,
      width: 320,
      height: 200,
      playerVars: { listType: "playlist", list: playlistId, origin: window.location.origin },
      events: { onReady: () => { ready = true; } },
    });
    // تصل القائمة بعد جاهزية المشغّل بلحظات
    while (Date.now() < deadline) {
      const ids = ready ? player.getPlaylist() : null;
      if (ids?.length) return [...ids];
      await wait(250);
    }
    return [];
  } finally {
    player?.destroy();
    holder.remove();
  }
}
