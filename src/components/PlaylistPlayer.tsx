"use client";
/* eslint-disable @next/next/no-img-element */

import { useEffect, useRef, useState } from "react";
import { PlayIcon } from "@/components/icons";
import { formatNumber, lessonsLabel } from "@/lib/arabic";
import type { PlaylistItem } from "@/lib/types";
import { youTubeLessonEmbedUrl } from "@/lib/youtube";
import { loadYouTubeApi, YOUTUBE_EMBED_HOST, YT_ENDED, type YTPlayer } from "@/lib/youtube-player";

/** سلسلة دروس، أو كتاب مسموع في عدة مقاطع (audio): مشغّل واحد مع فهرس بكل الدروس، وينتقل إلى الدرس التالي عند انتهاء الحالي. */
export function PlaylistPlayer({ title, items, audio = false, children }: { title: string; items: PlaylistItem[]; audio?: boolean; children?: React.ReactNode }) {
  const [current, setCurrent] = useState(0);
  // المقطع الذي فُتح به الإطار؛ يبقى الإطار نفسه عند تبديل الدرس حتى يسمح المتصفح بالتشغيل التلقائي
  const [frame, setFrame] = useState<string | null>(null);
  const iframe = useRef<HTMLIFrameElement>(null);
  const player = useRef<YTPlayer | null>(null);
  const list = useRef<HTMLOListElement>(null);
  const lessonTitle = (i: number) => items[i].title || `${audio ? "المقطع" : "الدرس"} ${formatNumber(i + 1)}`;

  function play(i: number) {
    setCurrent(i);
    if (player.current) player.current.loadVideoById(items[i].id);
    else setFrame(items[i].id);
  }
  const playRef = useRef(play);
  useEffect(() => { playRef.current = play; });
  const currentRef = useRef(current);
  useEffect(() => { currentRef.current = current; }, [current]);

  // إن تعذّر تحميل واجهة يوتيوب بقي الإطار يعمل، ويُبدَّل الدرس بتغيير رابطه
  useEffect(() => {
    if (!frame) return;
    let cancelled = false;
    loadYouTubeApi().then((api) => {
      if (cancelled || !iframe.current) return;
      new api.Player(iframe.current, {
        host: YOUTUBE_EMBED_HOST,
        events: {
          onReady: (e) => { if (!cancelled) player.current = e.target; },
          onStateChange: (e) => {
            if (!cancelled && e.data === YT_ENDED && currentRef.current + 1 < items.length) playRef.current(currentRef.current + 1);
          },
        },
      });
    }).catch(() => {});
    return () => { cancelled = true; player.current = null; };
  }, [frame, items.length]);

  // يبقى الدرس الحالي ظاهراً في الفهرس، دون تحريك الصفحة نفسها
  useEffect(() => {
    const ol = list.current;
    const row = ol?.children[current] as HTMLElement | undefined;
    if (!ol || !row) return;
    const top = row.offsetTop - ol.offsetTop;
    if (top < ol.scrollTop || top + row.offsetHeight > ol.scrollTop + ol.clientHeight) ol.scrollTo({ top: top - row.offsetHeight, behavior: "smooth" });
  }, [current]);

  return (
    <div className="grid lg:grid-cols-[3fr_2fr]">
      <div className="min-w-0">
        {frame ? (
          <iframe
            ref={iframe}
            key={frame}
            src={youTubeLessonEmbedUrl(frame, window.location.origin)}
            title={`${title}: ${lessonTitle(current)}`}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            referrerPolicy="strict-origin-when-cross-origin"
            allowFullScreen
            className="aspect-video w-full border-0 bg-black"
          />
        ) : (
          <button type="button" onClick={() => play(0)} aria-label={`تشغيل: ${title}`}
            className="group pattern-bg relative flex aspect-video w-full cursor-pointer items-center justify-center overflow-hidden">
            <img src={`https://i.ytimg.com/vi/${items[0].id}/hqdefault.jpg`} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover" />
            <span className="relative flex h-14 w-14 items-center justify-center rounded-full bg-brand-900/85 text-gold-200 ring-2 ring-gold-400 transition group-hover:scale-110">
              <PlayIcon width={26} height={26} />
            </span>
            <span className="absolute bottom-2 right-2 rounded-md bg-black/75 px-2 py-0.5 text-xs text-white">{lessonsLabel(items.length, audio)}</span>
          </button>
        )}
        {children}
      </div>
      {/* على الشاشات العريضة يأخذ الفهرس ارتفاع المشغّل ويُمرَّر داخله */}
      <div className="relative border-t border-gold-200 lg:border-r lg:border-t-0">
        <div className="flex flex-col lg:absolute lg:inset-0">
          <p className="flex items-center justify-between gap-3 bg-beige px-4 py-3 text-sm font-semibold text-brand-900">
            {audio ? "مقاطع الكتاب المسموع" : "دروس السلسلة"} <span className="font-normal text-muted">{lessonsLabel(items.length, audio)}</span>
          </p>
          <ol ref={list} aria-label={`${audio ? "مقاطع" : "دروس"} ${title}`} className="max-h-96 min-h-0 flex-1 divide-y divide-gold-100 overflow-y-auto overscroll-contain lg:max-h-none">
            {items.map((item, i) => (
              <li key={item.id}>
                <button type="button" onClick={() => play(i)} aria-current={frame && i === current ? "true" : undefined}
                  className={`flex w-full items-center gap-3 px-4 py-2.5 text-right text-sm transition-colors ${frame && i === current ? "bg-brand-50 font-semibold text-brand-900" : "hover:bg-paper"}`}>
                  <span className="w-7 shrink-0 text-center text-xs text-muted">{formatNumber(i + 1)}</span>
                  <img src={`https://i.ytimg.com/vi/${item.id}/default.jpg`} alt="" loading="lazy" width={72} height={40} className="h-10 w-[72px] shrink-0 rounded-md bg-beige object-cover" />
                  <span className="line-clamp-2 min-w-0 leading-snug">{lessonTitle(i)}</span>
                </button>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </div>
  );
}
