"use client";

import { useCallback, useEffect, useRef, useState } from "react";

export type AudioState = "idle" | "loading" | "ready" | "error";
export type Range = { start: number; end: number };

type Anchor = { at: number; content: number };

const position = (audio: HTMLAudioElement, anchor: Anchor) => (audio.seeking ? anchor.content : anchor.content + audio.currentTime - anchor.at);

function jump(audio: HTMLAudioElement, anchor: Anchor, content: number, duration: number): number {
  const target = Math.max(0, Math.min(content, duration - 0.2));
  const known = Number.isFinite(audio.duration) && audio.duration > 0;
  anchor.content = target;
  anchor.at = known ? target * (audio.duration / duration) : target;
  audio.currentTime = anchor.at;
  return target;
}

/**
 * يشغّل تسجيل المتن، ويبلّغ بالوقت مع كل إطار ليبقى التظليل ملازماً للصوت، ويكرر المدى المطلوب.
 *
 * ملفات MP3 هذه بلا فهرس، فيقدّر المتصفح مدتها وموضع القفز فيها من معدل البت، ويخطئ في بعضها بنحو ٠٫٥٪
 * (ثانية ونصف عند الدقيقة الخامسة). لذلك يُصحَّح كل قفز بنسبة المدة الحقيقية إلى المقدّرة،
 * ويُحسب وقت التسجيل من آخر موضع قُفز إليه لا من currentTime مباشرة.
 */
export function useMatnAudio({ src, duration }: { src: string; duration: number }) {
  const ref = useRef<HTMLAudioElement | null>(null);
  const loop = useRef<Range | null>(null);
  const until = useRef<number | null>(null);
  const [playing, setPlaying] = useState(false);
  const [state, setState] = useState<AudioState>("idle");
  /** مدة الملف تغيّرت عند الناشر، فتوقيت الكلمات لا يطابقه */
  const [mismatch, setMismatch] = useState(false);
  /** آخر قفزة: موضعها عند المتصفح (at) ويقابله من التسجيل (content) */
  const anchor = useRef<Anchor>({ at: 0, content: 0 });
  const listener = useRef<((t: number) => void) | null>(null);

  useEffect(() => {
    const audio = new Audio();
    audio.preload = "metadata";
    audio.src = src;
    ref.current = audio;
    anchor.current = { at: 0, content: 0 };
    let frame = 0;

    const sync = () => {
      let t = position(audio, anchor.current);
      const range = loop.current;
      if (range && !audio.paused && !audio.seeking && t >= range.end) t = jump(audio, anchor.current, range.start, duration);
      else if (until.current !== null && t >= until.current) {
        until.current = null;
        audio.pause();
      }
      listener.current?.(t);
    };
    const tick = () => { sync(); frame = requestAnimationFrame(tick); };
    const on: Record<string, () => void> = {
      play: () => { setPlaying(true); cancelAnimationFrame(frame); frame = requestAnimationFrame(tick); },
      pause: () => { setPlaying(false); cancelAnimationFrame(frame); sync(); },
      waiting: () => setState("loading"),
      playing: () => setState("ready"),
      canplay: () => setState("ready"),
      seeked: sync,
      timeupdate: sync, // يكفي وحده حين تكون الصفحة في الخلفية
      loadedmetadata: () => {
        setMismatch(Number.isFinite(audio.duration) && Math.abs(audio.duration / duration - 1) > 0.012);
        // قفزة طُلبت قبل معرفة المدة
        if (anchor.current.content > 0) jump(audio, anchor.current, anchor.current.content, duration);
      },
      error: () => { setState("error"); setPlaying(false); },
    };
    for (const [name, fn] of Object.entries(on)) audio.addEventListener(name, fn);
    return () => {
      for (const [name, fn] of Object.entries(on)) audio.removeEventListener(name, fn);
      cancelAnimationFrame(frame);
      audio.pause();
      audio.removeAttribute("src");
      audio.load();
      ref.current = null;
    };
  }, [src, duration]);

  const play = useCallback(() => {
    const audio = ref.current;
    if (!audio) return;
    if (audio.error) audio.load();
    setState((s) => (s === "ready" ? s : "loading"));
    audio.play().catch((e: unknown) => {
      // المقاطعة بأمر إيقاف ليست خطأ في الملف
      if (!(e instanceof DOMException && e.name === "AbortError")) setState(audio.error ? "error" : "ready");
    });
  }, []);
  const pause = useCallback(() => ref.current?.pause(), []);
  const seek = useCallback((t: number) => {
    const audio = ref.current;
    if (!audio) return;
    until.current = null;
    const at = jump(audio, anchor.current, t, duration);
    listener.current?.(at);
  }, [duration]);
  /** يشغّل مدى واحداً ثم يتوقف */
  const playRange = useCallback((range: Range) => {
    seek(range.start);
    until.current = range.end;
    play();
  }, [play, seek]);
  const setLoop = useCallback((range: Range | null) => { loop.current = range; }, []);
  const setRate = useCallback((rate: number) => { if (ref.current) { ref.current.defaultPlaybackRate = rate; ref.current.playbackRate = rate; } }, []);

  /** المستمع إلى الوقت واحد في كل حين، ويُبلَّغ بالموضع الحالي فور اشتراكه */
  const onTime = useCallback((fn: (t: number) => void) => {
    listener.current = fn;
    fn(ref.current ? position(ref.current, anchor.current) : 0);
    return () => { if (listener.current === fn) listener.current = null; };
  }, []);

  return { playing, state, mismatch, onTime, play, pause, seek, playRange, setLoop, setRate };
}
