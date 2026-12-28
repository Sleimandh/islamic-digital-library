"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { MatnLines } from "@/components/mutun/MatnLines";
import { ChevronLeft, ChevronRight, EyeIcon, EyeOffIcon, PauseIcon, PlayIcon, RepeatIcon } from "@/components/icons";
import { toArabicDigits } from "@/lib/arabic";
import { wordAt, type FlatWord, type MatnLayout } from "@/lib/matn-layout";
import type { useMatnAudio } from "@/lib/matn-player";
import type { Matn } from "@/lib/mutun";

type Repeat = "off" | "line" | "section";
const RATES = [1, 1.25, 1.5, 0.75];
const SIZES = ["text-xl sm:text-2xl", "text-2xl sm:text-3xl", "text-3xl sm:text-4xl"];

const clock = (t: number) => toArabicDigits(`${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, "0")}`);

export function MatnListen({ matn, layout, audio, section, onSection }: {
  matn: Matn;
  layout: MatnLayout;
  audio: ReturnType<typeof useMatnAudio>;
  section: number;
  onSection: (i: number) => void;
}) {
  const { words, lines, sections } = layout;
  const poem = matn.kind === "poem";
  const unit = poem ? "البيت" : "الفقرة";
  const root = useRef<HTMLDivElement>(null);
  const slider = useRef<HTMLInputElement>(null);
  const time = useRef<HTMLSpanElement>(null);
  const current = useRef({ word: -1, line: 0, section, second: -1 });
  const elements = useRef<{ words: HTMLElement[]; lines: HTMLElement[] }>({ words: [], lines: [] });
  const scrolledAt = useRef(0);
  const [repeat, setRepeat] = useState<Repeat>("off");
  const [rate, setRate] = useState(1);
  const [size, setSize] = useState(1);
  const [hidden, setHidden] = useState(false);
  const { playing, state, mismatch, onTime } = audio;
  const disabled = mismatch;

  useEffect(() => {
    const el = root.current!;
    elements.current = { words: [...el.querySelectorAll<HTMLElement>("[data-w]")], lines: [...el.querySelectorAll<HTMLElement>("[data-line]")] };
    // إذا كان القارئ يتصفح بنفسه فلا تسحب الصفحة من يده
    const onScroll = () => { scrolledAt.current = Date.now(); };
    window.addEventListener("wheel", onScroll, { passive: true });
    window.addEventListener("touchmove", onScroll, { passive: true });
    return () => {
      window.removeEventListener("wheel", onScroll);
      window.removeEventListener("touchmove", onScroll);
    };
  }, []);

  const loopRange = useCallback((mode: Repeat, line: number) => {
    if (mode === "off") return null;
    if (mode === "line") return { start: lines[line].start, end: lines[line].end };
    const inSection = sections[lines[line].section].lines;
    return { start: inSection[0].start, end: inSection[inSection.length - 1].end };
  }, [lines, sections]);

  // يُستدعى مع كل إطار أثناء التشغيل: يلمس العناصر مباشرة بلا إعادة رسم من React
  useEffect(() => {
    return onTime((t) => {
      const now = current.current;
      if (slider.current && document.activeElement !== slider.current) slider.current.value = String(t);
      if (Math.floor(t) !== now.second) {
        now.second = Math.floor(t);
        if (time.current) time.current.textContent = clock(t);
      }
      if (disabled) return;
      // المتصفح يقرّب موضع القفز، وقد يقع قبل أول الكلمة بقليل
      let word = wordAt(words, t + 0.03);
      // لا يبقى التظليل على آخر كلمة في السكتات الطويلة بين المقاطع
      if (word >= 0 && t > words[word].end + 1.2) word = -1;
      if (word === now.word) return;
      const { words: wordEls, lines: lineEls } = elements.current;
      wordEls[now.word]?.classList.remove("mw-on");
      now.word = word;
      if (word < 0) return;
      const el = wordEls[word];
      el?.classList.add("mw-on");
      const line = words[word].line;
      if (!lineEls[line]?.classList.contains("matn-line-on")) {
        root.current?.querySelector(".matn-line-on")?.classList.remove("matn-line-on");
        lineEls[line]?.classList.add("matn-line-on");
      }
      now.line = line;
      if (lines[line].section !== now.section) {
        now.section = lines[line].section;
        onSection(now.section);
      }
      if (el && Date.now() - scrolledAt.current > 4000) {
        const box = el.getBoundingClientRect();
        if (box.top < 110 || box.bottom > innerHeight - 210) {
          const smooth = !matchMedia("(prefers-reduced-motion: reduce)").matches;
          window.scrollTo({ top: scrollY + box.top - innerHeight * 0.32, behavior: smooth ? "smooth" : "instant" });
        }
      }
    });
  }, [disabled, lines, onSection, onTime, words]);

  const goToLine = (line: number, andPlay = playing) => {
    const target = lines[Math.max(0, Math.min(lines.length - 1, line))];
    scrolledAt.current = 0;
    current.current.line = target.i;
    audio.setLoop(loopRange(repeat, target.i));
    audio.seek(target.start);
    if (andPlay) audio.play();
  };
  const pickWord = (w: FlatWord, el: HTMLElement) => {
    if (hidden && !el.dataset.shown && !el.classList.contains("mw-on")) { el.dataset.shown = "1"; return; }
    if (disabled) return;
    audio.setLoop(loopRange(repeat, w.line));
    audio.seek(w.start);
    audio.play();
  };
  const changeRepeat = () => {
    const next: Repeat = repeat === "off" ? "line" : repeat === "line" ? "section" : "off";
    setRepeat(next);
    audio.setLoop(loopRange(next, current.current.line));
  };
  const changeRate = () => {
    const next = RATES[(RATES.indexOf(rate) + 1) % RATES.length];
    setRate(next);
    audio.setRate(next);
  };
  const toggleHidden = () => {
    elements.current.words.forEach((el) => delete el.dataset.shown);
    setHidden((v) => !v);
  };

  const tool = "flex h-11 items-center gap-2 rounded-full border border-gold-200 bg-white px-4 text-sm font-semibold text-brand-900 transition hover:border-gold-400 active:scale-[0.97]";
  const repeatLabel = repeat === "off" ? "بلا تكرار" : repeat === "line" ? `يكرر ${unit}` : "يكرر المقطع";

  return (
    <div ref={root}>
      <div className="mb-6 flex flex-wrap items-center gap-2.5">
        <label className={`${tool} min-w-0 max-w-full`}>
          <span className="shrink-0 text-muted">المقطع</span>
          <select value={section} onChange={(e) => { const i = Number(e.target.value); onSection(i); current.current.section = i; goToLine(sections[i].lines[0].i); document.getElementById(`matn-s${i}`)?.scrollIntoView({ behavior: "smooth", block: "start" }); }}
            className="min-w-0 flex-1 truncate bg-transparent font-display text-base font-bold outline-none">
            {sections.map((s) => <option key={s.i} value={s.i}>{s.title}</option>)}
          </select>
        </label>
        <button type="button" onClick={toggleHidden} aria-pressed={hidden} className={`${tool} ${hidden ? "!border-brand-800 !bg-brand-800 !text-white" : ""}`}>
          {hidden ? <EyeIcon width={18} height={18} /> : <EyeOffIcon width={18} height={18} />} {hidden ? "أظهر الكلمات" : "أخفِ الكلمات"}
        </button>
        <button type="button" onClick={() => setSize((s) => (s + 1) % SIZES.length)} className={tool} aria-label="تغيير حجم الخط">
          <span aria-hidden className="font-display text-xl leading-none">أ</span> حجم الخط
        </button>
      </div>
      {hidden && <p className="mb-5 text-sm text-muted">الكلمات مخفية: تظهر كل كلمة حين ينطقها القارئ، أو اضغط على موضعها لتراها.</p>}
      {mismatch && <Notice>تغيّر ملف التسجيل عند الناشر، فأوقفنا تظليل الكلمات حتى لا يخالف الصوت. ما زال بإمكانك الاستماع والقراءة.</Notice>}

      <div className={`matn font-display ${SIZES[size]} ${hidden ? "matn-hidden" : ""}`}>
        {sections.map((s) => (
          <section key={s.i} id={`matn-s${s.i}`} className="mb-10 scroll-mt-28">
            <h2 className="ornament-divider mb-4 text-center text-xl font-bold text-gold-700 sm:text-2xl"><span className="max-w-[75%]">{s.title}</span></h2>
            <MatnLines lines={s.lines} poem={poem} renderWord={(w) => (
              <span key={w.i}><span data-w={w.i} onClick={(e) => pickWord(w, e.currentTarget)} className={`mw ${w.quran ? "text-brand-600" : ""}`}>{w.text}</span>{" "}</span>
            )} />
          </section>
        ))}
      </div>

      <div className="fixed inset-x-0 bottom-0 z-30 px-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] sm:px-4 sm:pb-4">
        {state === "error" && (
          <p role="alert" className="pop-in mx-auto mb-2 max-w-3xl rounded-2xl border border-gold-400 bg-gold-100 px-5 py-3 text-sm leading-7 text-ink shadow-lg">
            تعذّر تشغيل التسجيل من موقع الناشر. تحقق من اتصالك ثم أعد المحاولة، أو{" "}
            <a href={matn.page} target="_blank" rel="noopener noreferrer" className="font-bold text-brand-700 underline">افتح التسجيل في موقعه</a>.
          </p>
        )}
        <div className="learning-panel mx-auto max-w-3xl rounded-3xl px-4 pb-3 pt-3.5 text-white sm:px-6">
          <div className="flex items-center gap-3 text-xs text-gold-200">
            <span ref={time} className="w-10 text-center tabular-nums">{clock(0)}</span>
            <input ref={slider} type="range" min={0} max={matn.duration} step={0.1} defaultValue={0} aria-label="موضع التشغيل"
              onChange={(e) => { audio.setLoop(null); setRepeat("off"); scrolledAt.current = 0; audio.seek(Number(e.target.value)); }}
              onPointerUp={(e) => e.currentTarget.blur()} className="h-6 min-w-0 flex-1 cursor-pointer accent-gold-400" />
            <span className="w-10 text-center tabular-nums">{clock(matn.duration)}</span>
          </div>
          <div className="mt-1 grid grid-cols-[1fr_auto_1fr] items-center gap-2">
            <button type="button" onClick={changeRepeat} disabled={disabled} className={`flex h-11 items-center gap-1.5 justify-self-start rounded-full px-3 text-xs font-semibold transition active:scale-95 disabled:opacity-40 sm:text-sm ${repeat === "off" ? "bg-white/10 text-brand-100" : "bg-gold-400 text-brand-950"}`}>
              <RepeatIcon width={18} height={18} /> {repeatLabel}
            </button>
            <div className="flex items-center gap-2 sm:gap-3">
              <button type="button" onClick={() => goToLine(current.current.line - 1)} disabled={disabled} aria-label={poem ? "البيت السابق" : "الفقرة السابقة"} className="flex h-11 w-11 items-center justify-center rounded-full bg-white/10 transition hover:bg-white/20 active:scale-90 disabled:opacity-40"><ChevronRight /></button>
              <button type="button" onClick={() => { scrolledAt.current = 0; if (playing) audio.pause(); else audio.play(); }} aria-label={playing ? "إيقاف مؤقت" : "تشغيل"}
                className="shine-button flex h-16 w-16 items-center justify-center rounded-full text-brand-950">
                {state === "loading" && playing ? <span className="h-7 w-7 animate-spin rounded-full border-[3px] border-brand-950/25 border-t-brand-950" /> : playing ? <PauseIcon width={30} height={30} /> : <PlayIcon width={30} height={30} />}
              </button>
              <button type="button" onClick={() => goToLine(current.current.line + 1)} disabled={disabled} aria-label={poem ? "البيت التالي" : "الفقرة التالية"} className="flex h-11 w-11 items-center justify-center rounded-full bg-white/10 transition hover:bg-white/20 active:scale-90 disabled:opacity-40"><ChevronLeft /></button>
            </div>
            <button type="button" onClick={changeRate} className="h-11 justify-self-end rounded-full bg-white/10 px-3 text-xs font-semibold text-brand-100 transition hover:bg-white/20 active:scale-95 sm:text-sm">
              السرعة {toArabicDigits(rate).replace(".", "٫")}×
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function Notice({ children }: { children: ReactNode }) {
  return <p role="status" className="mb-5 rounded-2xl border border-gold-400 bg-gold-100 px-5 py-4 leading-8 text-ink">{children}</p>;
}
