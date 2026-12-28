"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { HeardWord } from "@/lib/recitation";

/* واجهة التعرّف على الكلام في المتصفح ليست في تعريفات TypeScript القياسية */
type Alternative = { transcript: string };
type RecognitionResult = { length: number; isFinal: boolean; [i: number]: Alternative };
type RecognitionEvent = { results: { length: number; [i: number]: RecognitionResult } };
type Recognition = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  start(): void;
  stop(): void;
  abort(): void;
  onresult: ((e: RecognitionEvent) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
};
type RecognitionClass = new () => Recognition;

export type SpeechError = "denied" | "no-mic" | "network" | "service" | "failed";

export function getRecognitionClass(): RecognitionClass | undefined {
  if (typeof window === "undefined") return undefined;
  const w = window as unknown as { SpeechRecognition?: RecognitionClass; webkitSpeechRecognition?: RecognitionClass };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition;
}

const split = (s: string) => s.trim().split(/\s+/).filter(Boolean);

function readResults(e: RecognitionEvent): HeardWord[] {
  const words: HeardWord[] = [];
  for (let r = 0; r < e.results.length; r++) {
    const result = e.results[r];
    const alternatives: string[] = [];
    for (let a = 1; a < result.length; a++) alternatives.push(...split(result[a].transcript));
    for (const text of split(result[0].transcript)) words.push(alternatives.length ? { text, alternatives } : { text });
  }
  return words;
}

/**
 * يستمع إلى القارئ ويعيد كلماته أولاً بأول. المتصفح ينهي الجلسة عند السكوت،
 * فتُستأنف تلقائياً ويُضم ما سُمع في كل جلسة إلى ما قبلها حتى يوقفها القارئ.
 */
export function useSpeech(onWords: (words: HeardWord[]) => void) {
  const [listening, setListening] = useState(false);
  const [error, setError] = useState<SpeechError | null>(null);
  const recognition = useRef<Recognition | null>(null);
  const wanted = useRef(false);
  const committed = useRef<HeardWord[]>([]);
  const session = useRef<HeardWord[]>([]);
  const callback = useRef(onWords);
  useEffect(() => { callback.current = onWords; }, [onWords]);

  const stop = useCallback(() => {
    wanted.current = false;
    try { recognition.current?.stop(); } catch { /* توقفت من قبل */ }
    setListening(false);
  }, []);

  const start = useCallback(() => {
    const Recognizer = getRecognitionClass();
    if (!Recognizer) return;
    recognition.current?.abort();
    committed.current = [];
    session.current = [];
    wanted.current = true;
    setError(null);
    setListening(true);

    let quickEnds = 0;
    const open = () => {
      const rec = new Recognizer();
      recognition.current = rec;
      const openedAt = Date.now();
      rec.lang = "ar-SA";
      rec.interimResults = true;
      rec.maxAlternatives = 4;
      // كروم على أندرويد يكرر النتائج في الوضع المتصل
      rec.continuous = !/Android/i.test(navigator.userAgent);
      rec.onresult = (e) => {
        if (recognition.current !== rec) return;
        quickEnds = 0;
        session.current = readResults(e);
        callback.current([...committed.current, ...session.current]);
      };
      rec.onerror = (e) => {
        if (recognition.current !== rec || e.error === "no-speech" || e.error === "aborted") return;
        const known: Record<string, SpeechError> = { "not-allowed": "denied", "service-not-allowed": "service", "audio-capture": "no-mic", network: "network" };
        setError(known[e.error] ?? "failed");
        wanted.current = false;
        setListening(false);
      };
      rec.onend = () => {
        if (recognition.current !== rec) return;
        committed.current = [...committed.current, ...session.current];
        session.current = [];
        if (!wanted.current) return;
        if (Date.now() - openedAt < 700 && ++quickEnds > 5) {
          wanted.current = false;
          setError("failed");
          setListening(false);
          return;
        }
        setTimeout(() => { if (wanted.current && recognition.current === rec) open(); }, 120);
      };
      try {
        rec.start();
      } catch {
        wanted.current = false;
        setError("failed");
        setListening(false);
      }
    };
    open();
  }, []);

  useEffect(() => () => {
    wanted.current = false;
    const rec = recognition.current;
    recognition.current = null;
    rec?.abort();
  }, []);

  return { listening, error, start, stop };
}
