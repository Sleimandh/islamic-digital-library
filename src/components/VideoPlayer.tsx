"use client";
/* eslint-disable @next/next/no-img-element */

import { useState } from "react";
import { PlayIcon } from "@/components/icons";
import { youTubeEmbedUrl, type YouTubeRef } from "@/lib/youtube";

/** صورة المقطع أولاً، ولا يُحمَّل مشغّل يوتيوب إلا عند الضغط. */
export function VideoPlayer({ title, youtube_id, playlist_id, audio = false }: YouTubeRef & { title: string; audio?: boolean }) {
  const [playing, setPlaying] = useState(false);
  if (playing) {
    return (
      <iframe
        src={youTubeEmbedUrl({ youtube_id, playlist_id })}
        title={title}
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
        referrerPolicy="strict-origin-when-cross-origin"
        allowFullScreen
        className="aspect-video w-full border-0 bg-black"
      />
    );
  }
  return (
    <button type="button" onClick={() => setPlaying(true)} aria-label={`تشغيل: ${title}`}
      className="group pattern-bg relative flex aspect-video w-full cursor-pointer items-center justify-center overflow-hidden">
      {youtube_id && <img src={`https://i.ytimg.com/vi/${youtube_id}/hqdefault.jpg`} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover" />}
      <span className="relative flex h-14 w-14 items-center justify-center rounded-full bg-brand-900/85 text-gold-200 ring-2 ring-gold-400 transition group-hover:scale-110">
        <PlayIcon width={26} height={26} />
      </span>
      {(audio || playlist_id) && <span className="absolute bottom-2 right-2 rounded-md bg-black/75 px-2 py-0.5 text-xs text-white">{audio ? "قراءة صوتية" : "سلسلة دروس"}</span>}
    </button>
  );
}
