"use client";

import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { MatnLines } from "@/components/mutun/MatnLines";
import { EyeIcon, MicIcon, PlayIcon, RepeatIcon, StopIcon } from "@/components/icons";
import { formatNumber, toArabicDigits } from "@/lib/arabic";
import { revealEnds, type FlatWord, type MatnLayout } from "@/lib/matn-layout";
import type { useMatnAudio } from "@/lib/matn-player";
import type { Matn } from "@/lib/mutun";
import { compareRecitation, reachedWord, type HeardPhrase, type WordResult } from "@/lib/recitation";
import { getRecognitionClass, useSpeech, type SpeechError } from "@/lib/speech";

const ERRORS: Record<SpeechError, string> = {
  denied: "لم يُسمح للموقع باستعمال الميكروفون. اسمح به من إعدادات المتصفح لهذا الموقع ثم أعد المحاولة.",
  "no-mic": "لم نجد ميكروفوناً يعمل في جهازك.",
  network: "انقطع الاتصال بخدمة التعرّف على الصوت. تحقق من الإنترنت ثم أعد المحاولة.",
  service: "خدمة التعرّف على الصوت معطّلة في جهازك. في iPhone وiPad فعّل «الإملاء» من الإعدادات ← عام ← لوحة المفاتيح، ثم أعد المحاولة.",
  failed: "تعذّر التعرّف على الصوت في هذا المتصفح. جرّب Chrome أو Safari بآخر إصدار.",
};

const LOOK: Record<WordResult["status"], string> = {
  ok: "text-brand-700",
  unsure: "text-gold-700 underline decoration-gold-500 decoration-dotted decoration-2 underline-offset-[0.35em]",
  wrong: "text-red-700 underline decoration-red-600 decoration-2 underline-offset-[0.35em]",
  missed: "text-red-700 line-through decoration-red-600/70 decoration-2",
  rest: "text-muted/60",
};

const noSubscription = () => () => {};

/** موضع يحتاج إعادة: كلماته، وأول وآخر ما يُعاد معها ليستقيم المعنى */
type Spot = { targets: number[]; from: number; to: number };
const AROUND = 5;

function findSpots(targets: number[], layout: MatnLayout, poem: boolean): Spot[] {
  const spots: Spot[] = [];
  for (const i of targets) {
    const line = layout.lines[layout.words[i].line];
    const last = spots[spots.length - 1];
    if (last && last.to >= i) {
      last.targets.push(i);
      if (!poem) last.to = Math.max(last.to, Math.min(line.last, i + AROUND));
    } else {
      spots.push(poem && line.number ? { targets: [i], from: line.first, to: line.last } : { targets: [i], from: Math.max(line.first, i - AROUND), to: Math.min(line.last, i + AROUND) });
    }
  }
  return spots;
}

export function MatnRecite({ matn, layout, audio, section, onSection }: {
  matn: Matn;
  layout: MatnLayout;
  audio: ReturnType<typeof useMatnAudio>;
  section: number;
  onSection: (i: number) => void;
}) {
  const { lines, sections, words } = layout;
  const poem = matn.kind === "poem";
  const supported = useSyncExternalStore(noSubscription, () => Boolean(getRecognitionClass()), () => true);
  const [range, setRange] = useState(() => bounds(section));
  const [phase, setPhase] = useState<"setup" | "listening" | "result">("setup");
  const [heard, setHeard] = useState<HeardPhrase[]>([]);
  const [accepted, setAccepted] = useState<ReadonlySet<number>>(new Set());
  const [selected, setSelected] = useState<number | null>(null);
  const [showText, setShowText] = useState(false);
  /** ما كشفه القارئ حين نسي، بآخر كلمة في كل جزء؛ والقيمة: أهو مكشوف الآن أم أعاد إخفاءه */
  const [revealed, setRevealed] = useState<ReadonlyMap<number, boolean>>(new Map());
  const [retry, setRetry] = useState<Spot | null>(null);
  const [again, setAgain] = useState<HeardPhrase[]>([]);
  const [note, setNote] = useState<{ spot: Spot; cleared: number; left: number } | null>(null);
  const pending = useRef<{ phrases: HeardPhrase[]; timer: number; mode: "all" | "retry" | "off" }>({ phrases: [], timer: 0, mode: "all" });
  const top = useRef<HTMLDivElement>(null);

  function bounds(i: number) {
    const inSection = i < 0 ? lines : sections[i].lines;
    return { from: inSection[0].i, to: inSection[inSection.length - 1].i };
  }

  const speech = useSpeech((next) => {
    // نتائج المتصفح تتوالى بسرعة، والمقارنة تكفي مرات قليلة في الثانية
    const p = pending.current;
    if (p.mode === "off") return;
    p.phrases = next;
    if (!p.timer) p.timer = window.setTimeout(() => {
      p.timer = 0;
      if (p.mode === "all") setHeard(p.phrases);
      else if (p.mode === "retry") {
        setAgain(p.phrases);
        if (retry && heardAgain(retry).length === retry.targets.length) endRetry(retry);
      }
    }, 220);
  });
  useEffect(() => { const p = pending.current; return () => clearTimeout(p.timer); }, []);

  const chosen = useMemo(() => lines.slice(range.from, range.to + 1), [lines, range]);
  const first = chosen[0].first;
  const expected = useMemo(() => words.slice(first, chosen[chosen.length - 1].last + 1).map((w) => w.text), [chosen, first, words]);
  const checked = useMemo(() => compareRecitation(expected, heard), [expected, heard]);
  const reached = useMemo(() => reachedWord(checked.words), [checked]);

  const listening = phase === "listening" && speech.listening;
  const finished = phase === "result" || (phase === "listening" && !speech.listening);

  const start = () => {
    audio.pause();
    setRevealed(new Map());
    setHeard([]);
    pending.current.phrases = [];
    pending.current.mode = "all";
    setRetry(null);
    setNote(null);
    setAccepted(new Set());
    setSelected(null);
    setPhase("listening");
    speech.start();
  };
  const finish = () => {
    speech.stop();
    setPhase("result");
    top.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };
  const reset = () => {
    speech.stop();
    setHeard([]);
    setRetry(null);
    setNote(null);
    setSelected(null);
    setPhase("setup");
  };

  // من نسي تتمة البيت يكشفه بالضغط عليه، والتسميع مستمر
  const ends = useMemo(() => chosen.flatMap(revealEnds), [chosen]);
  const partOf = (i: number) => ends.find((end) => end >= i);
  const canReveal = listening && !showText;
  const toggleReveal = (i: number) => {
    const end = partOf(i);
    if (end === undefined || end <= first + reached) return;
    setRevealed(new Map(revealed).set(end, !revealed.get(end)));
  };
  const revealNext = () => {
    const end = ends.find((e) => e > first + reached && !revealed.get(e));
    if (end === undefined) return;
    setRevealed(new Map(revealed).set(end, true));
    keepVisible(Math.max(first + reached + 1, (ends[ends.indexOf(end) - 1] ?? first - 1) + 1));
  };
  const revealedLines = new Set([...revealed.keys()].map((end) => words[end].line));

  // إعادة موضع واحد: ما سُمع فيها صحيحاً يصحّح ما قبله، ولا تزيد القارئ أخطاء
  const startRetry = (spot: Spot) => {
    audio.pause();
    pending.current.phrases = [];
    pending.current.mode = "retry";
    setAgain([]);
    setSelected(null);
    setNote(null);
    setRetry(spot);
    setPhase("result");
    document.querySelector(`[data-r="${spot.targets[0]}"]`)?.scrollIntoView({ behavior: "smooth", block: "center" });
    speech.start();
  };
  function heardAgain(spot: Spot): number[] {
    const result = compareRecitation(words.slice(spot.from, spot.to + 1).map((w) => w.text), pending.current.phrases).words;
    return spot.targets.filter((i) => result[i - spot.from].status === "ok");
  }
  function endRetry(spot: Spot) {
    const cleared = heardAgain(spot);
    pending.current.mode = "off";
    speech.stop();
    setAccepted((old) => new Set([...old, ...cleared]));
    setRetry(null);
    setNote({ spot, cleared: cleared.length, left: spot.targets.length - cleared.length });
  }

  // أبقِ موضع القارئ ظاهراً وهو يسمّع
  useEffect(() => {
    if (!listening || reached < 0) return;
    keepVisible(first + reached);
  }, [first, listening, reached]);

  const status = (i: number): WordResult => {
    const result = checked.words[i - first];
    return accepted.has(i) && result.status !== "rest" ? { status: "ok" } : result;
  };

  const spots = finished ? findSpots(chosen.flatMap((l) => l.parts.flat()).map((w) => w.i).filter((i) => !["ok", "rest"].includes(status(i).status)), layout, poem) : [];
  const spotOf = (i: number) => spots.find((s) => s.targets.includes(i));

  const renderWord = (w: FlatWord) => {
    if (finished) {
      const s = status(w.i);
      const mistake = s.status !== "ok" && s.status !== "rest";
      return (
        <span key={w.i}>
          {mistake
            ? <button type="button" data-r={w.i} onClick={() => { setSelected(w.i); setNote(null); }} disabled={retry !== null} aria-label={`${w.text}: ${s.status === "missed" ? "سقطت" : s.status === "wrong" ? "مبدّلة" : "لم نتيقن منها"}`} className={`rounded-lg px-0.5 transition hover:bg-gold-100 ${selected === w.i || retry?.targets.includes(w.i) ? "bg-gold-200" : ""} ${LOOK[s.status]}`}>{w.text}</button>
            : <span data-r={w.i} className={LOOK[s.status]}>{w.text}</span>}{" "}
        </span>
      );
    }
    const done = phase === "listening" && w.i - first <= reached;
    const s = done ? status(w.i).status : "rest";
    // آخر ما نُطق قد يتغيّر ظن المتصفح فيه، فلا يُحكم عليه بخطأ بعد
    const settled = s === "ok" || w.i - first < reached - 2;
    const look = done ? LOOK[settled ? s : "rest"] : showText || (listening && revealed.get(partOf(w.i)!)) ? "" : "mw-veiled";
    return <span key={w.i}><span data-r={w.i} className={`mw ${canReveal && !done ? "" : "!cursor-default"} ${look}`}>{w.text}</span>{" "}</span>;
  };

  if (!supported) {
    return (
      <div className="mx-auto max-w-2xl rounded-3xl border border-gold-200 bg-white p-8 text-center">
        <MicIcon width={44} height={44} className="mx-auto text-gold-600" />
        <h2 className="mt-4 font-display text-2xl font-bold text-brand-900">هذا المتصفح لا يدعم التعرّف على الصوت</h2>
        <p className="mt-3 leading-8 text-muted">افتح الصفحة في Chrome أو Edge أو Safari لتسمّع حفظك. وفي كل المتصفحات يمكنك أن تختبر نفسك بزر «أخفِ الكلمات» في تبويب «استمع واحفظ».</p>
      </div>
    );
  }

  const select = "h-12 w-full rounded-xl border border-gold-200 bg-paper px-3 font-semibold text-brand-900";
  const whole = range.from === 0 && range.to === lines.length - 1;
  const sectionValue = whole ? -1 : sections.findIndex((s) => { const b = bounds(s.i); return b.from === range.from && b.to === range.to; });
  const unitName = poem ? "البيت" : "الفقرة";
  const lineLabel = (i: number) => {
    const text = lines[i].parts[0].slice(0, 4).map((w) => w.text).join(" ");
    return `${lines[i].number ? `${toArabicDigits(lines[i].number)}. ` : ""}${text}…`;
  };
  const changeRange = (from: number, to: number) => {
    setRange({ from, to: Math.max(from, to) });
    onSection(lines[from].section);
  };

  return (
    <div ref={top} className="scroll-mt-28">
      {phase === "setup" && (
        <div className="mx-auto mb-8 max-w-3xl rounded-3xl border border-gold-200 bg-white p-5 sm:p-8">
          <h2 className="font-display text-2xl font-bold text-brand-900">ماذا ستسمّع؟</h2>
          <div className="mt-5 grid gap-4 sm:grid-cols-3">
            <label className="block text-sm font-semibold text-muted sm:col-span-3">
              المقطع
              <select className={`${select} mt-1.5 font-display text-lg`} value={sectionValue === -1 && !whole ? "" : sectionValue} onChange={(e) => { const b = bounds(Number(e.target.value)); changeRange(b.from, b.to); }}>
                {sectionValue === -1 && !whole && <option value="">مدى أختاره بنفسي</option>}
                {sections.map((s) => <option key={s.i} value={s.i}>{s.title}</option>)}
                <option value={-1}>المتن كاملاً</option>
              </select>
            </label>
            <div className="grid gap-4 sm:col-span-3 sm:grid-cols-2">
              <label className="block min-w-0 text-sm font-semibold text-muted">
                من {unitName}
                <select className={`${select} mt-1.5`} value={range.from} onChange={(e) => { const from = Number(e.target.value); changeRange(from, range.to); }}>
                  {lines.map((l) => <option key={l.i} value={l.i}>{lineLabel(l.i)}</option>)}
                </select>
              </label>
              <label className="block min-w-0 text-sm font-semibold text-muted">
                إلى {unitName}
                <select className={`${select} mt-1.5`} value={range.to} onChange={(e) => changeRange(range.from, Number(e.target.value))}>
                  {lines.slice(range.from).map((l) => <option key={l.i} value={l.i}>{lineLabel(l.i)}</option>)}
                </select>
              </label>
            </div>
          </div>
          <label className="mt-5 flex cursor-pointer items-center gap-3 font-semibold text-ink">
            <input type="checkbox" checked={showText} onChange={(e) => setShowText(e.target.checked)} className="h-5 w-5 accent-brand-700" /> أظهر النص أثناء التسميع
          </label>
          <button type="button" onClick={start} className="shine-button mt-6 flex w-full items-center justify-center gap-3 rounded-full px-6 py-4 text-lg font-bold text-brand-950">
            <MicIcon width={24} height={24} /> ابدأ التسميع
          </button>
          <p className="mt-4 text-sm leading-7 text-muted">
            تظهر الكلمات كلما نطقتها، وإن نسيت فاضغط على {poem ? "البيت لتكشفه" : "الموضع لينكشف"}. الأحمر موضع خطأ أو سقط، والذهبي كلمة لم نتيقّن منها لأن السماع الآلي قد يخطئ، ويمكنك أن تعيد نطق أي موضع فيُصحَّح.
            التصحيح للكلمات لا للتشكيل ومخارج الحروف، ولا يغني عن التسميع على شيخ.
            يحوّل متصفحك صوتك إلى كلمات عبر خدمته (Google أو Apple)، ولا يحفظ موقعنا صوتك.
          </p>
        </div>
      )}

      {speech.error && <p role="alert" className="mx-auto mb-6 max-w-3xl rounded-2xl border border-red-300 bg-red-50 px-5 py-4 leading-8 text-red-900">{ERRORS[speech.error]}</p>}

      {finished && <Summary results={checked.words.map((_, k) => status(first + k))} extras={checked.extras} poem={poem} revealed={revealedLines.size} total={expected.length} spots={spots.length} onFix={spots.length && !retry ? () => startRetry(spots[0]) : undefined} onAgain={start} onReset={reset} />}

      {canReveal && <p className="mb-3 text-center text-sm leading-7 text-muted">نسيت التتمة؟ اضغط على {poem ? "البيت" : "موضعها"} {poem ? "لتكشفه، ثم اضغط مرة أخرى لتخفيه" : "لينكشف، ثم اضغط مرة أخرى ليختفي"}.</p>}

      <div className="matn rounded-3xl border border-gold-200 bg-white px-1 py-5 font-display text-2xl sm:px-5 sm:py-8 sm:text-3xl">
        <MatnLines
          lines={chosen}
          poem={poem}
          renderWord={renderWord}
          onPress={canReveal ? toggleReveal : undefined}
          note={(l) => finished && revealedLines.has(l.i) ? "كشفته أثناء التسميع" : undefined}
        />
      </div>

      {listening && (
        <div className="fixed inset-x-0 bottom-0 z-30 px-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] sm:px-4 sm:pb-4">
          <div className="learning-panel mx-auto flex max-w-3xl items-center gap-3 rounded-3xl px-4 py-4 text-white sm:gap-4 sm:px-5">
            <span className="mic-pulse relative isolate flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-red-700"><MicIcon width={24} height={24} /></span>
            <p aria-live="polite" className="min-w-0 flex-1">
              <span className="block text-xs text-gold-200">{heard.length ? "سمعنا" : "نسمعك الآن"}</span>
              <span className="block truncate font-display text-lg" dir="rtl">{heard.length ? lastWords(heard, 3) : "تفضّل، ابدأ"}</span>
            </p>
            {canReveal && (
              <button type="button" onClick={revealNext} aria-label={poem ? "نسيت، اكشف البيت" : "نسيت، اكشف التتمة"} title={poem ? "اكشف البيت" : "اكشف التتمة"} className="-me-1 flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-gold-400/60 text-gold-200 transition hover:bg-white/10 active:scale-95">
                <EyeIcon width={22} height={22} />
              </button>
            )}
            <button type="button" onClick={finish} className="flex h-12 shrink-0 items-center gap-2 rounded-full bg-gold-400 px-5 font-bold text-brand-950 transition hover:bg-gold-200 active:scale-95">
              <StopIcon width={20} height={20} /> أنهيت
            </button>
          </div>
        </div>
      )}

      {retry && (
        <div className="fixed inset-x-0 bottom-0 z-30 px-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] sm:px-4 sm:pb-4">
          <div role="dialog" aria-label="إعادة موضع" className="learning-panel pop-in mx-auto max-w-3xl rounded-3xl px-5 py-4 text-white">
            <div className="flex items-center gap-4">
              <span className={`relative isolate flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-red-700 ${speech.listening ? "mic-pulse" : ""}`}><MicIcon width={24} height={24} /></span>
              <p className="min-w-0 flex-1 leading-7">
                <span className="block text-sm text-gold-200">أعد من «{words[retry.from].text}» إلى «{words[retry.to].text}»</span>
                <span aria-live="polite" className="block truncate font-display text-lg" dir="rtl">{again.length ? lastWords(again) : "نسمعك الآن"}</span>
              </p>
              <button type="button" onClick={() => endRetry(retry)} className="flex h-12 shrink-0 items-center gap-2 rounded-full bg-gold-400 px-5 font-bold text-brand-950 transition hover:bg-gold-200 active:scale-95">
                <StopIcon width={20} height={20} /> أنهيت
              </button>
            </div>
          </div>
        </div>
      )}

      {finished && note && !retry && selected === null && (
        <div className="fixed inset-x-0 bottom-0 z-30 px-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] sm:px-4 sm:pb-4">
          <div role="status" className="pop-in mx-auto flex max-w-2xl flex-wrap items-center gap-3 rounded-3xl border border-gold-400 bg-white p-5 shadow-2xl">
            <p className="min-w-0 flex-1 basis-56 leading-8 text-ink">
              {note.left === 0 ? "أحسنت، سمعناها صحيحة." : note.cleared ? `صُحّح بعضها، وبقي ${formatNumber(note.left)} لم نسمعها كما في المتن.` : "لم نسمعها كما في المتن. استمع إليها ثم أعدها، أو اضغط عليها إن كنت متيقناً منها."}
            </p>
            {spots.length > 0 && (
              <button type="button" onClick={() => startRetry(spots.find((s) => s.to >= (note.left ? note.spot.from : note.spot.to + 1)) ?? spots[0])} className="flex h-11 items-center gap-2 rounded-full bg-brand-800 px-5 font-semibold text-white transition hover:bg-brand-700 active:scale-95">
                <MicIcon width={18} height={18} /> {note.left === 0 ? "الموضع التالي" : "أعد مرة أخرى"}
              </button>
            )}
            <button type="button" onClick={() => setNote(null)} className="h-11 rounded-full px-4 font-semibold text-muted hover:text-ink">إغلاق</button>
          </div>
        </div>
      )}

      {finished && !retry && selected !== null && (() => {
        const w = words[selected];
        const s = status(selected);
        const line = lines[w.line];
        const spot = spotOf(selected);
        const from = spot ? words[spot.from] : words[line.first];
        const to = spot ? words[spot.to] : words[line.last];
        return (
          <div className="fixed inset-x-0 bottom-0 z-30 px-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] sm:px-4 sm:pb-4">
            <div key={selected} role="dialog" aria-label="تفصيل الكلمة" className="pop-in mx-auto max-w-2xl rounded-3xl border border-gold-400 bg-white p-5 shadow-2xl">
              <p className="font-display text-2xl font-bold text-brand-900">{w.text}</p>
              <p className="mt-1 leading-8 text-muted">
                {s.status === "unsure"
                  ? <>لم نتيقّن من هذه الكلمة{s.heard && <>، وسمعناها: <strong className="font-display text-lg text-gold-700">{s.heard}</strong></>}. قد يكون الخطأ من السماع الآلي، ولم نحسبها عليك.</>
                  : s.status === "missed" ? "لم نسمع هذه الكلمة في تسميعك."
                  : s.heard ? <>سمعنا مكانها: <strong className="font-display text-lg text-red-700">{s.heard}</strong></> : "احتُسبت صحيحة."}
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                {spot && (
                  <button type="button" onClick={() => startRetry(spot)} className="flex h-11 items-center gap-2 rounded-full bg-brand-800 px-5 font-semibold text-white transition hover:bg-brand-700 active:scale-95">
                    <MicIcon width={18} height={18} /> {poem ? "أعد البيت" : "أعد الموضع"}
                  </button>
                )}
                {!audio.mismatch && to.end > from.start && (
                  <button type="button" onClick={() => audio.playRange({ start: from.start, end: to.i === line.last ? line.end : to.end + 0.15 })} className="flex h-11 items-center gap-2 rounded-full border border-gold-400 px-5 font-semibold text-brand-900 transition hover:bg-gold-100 active:scale-95">
                    <PlayIcon width={18} height={18} /> {poem ? "اسمع البيت" : "اسمع الموضع"}
                  </button>
                )}
                <button type="button" onClick={() => { setAccepted(new Set(accepted).add(selected)); setSelected(null); }} className="h-11 rounded-full border border-gold-400 px-5 font-semibold text-brand-900 transition hover:bg-gold-100 active:scale-95">قلتها صحيحة</button>
                <button type="button" onClick={() => { audio.pause(); setSelected(null); }} className="h-11 rounded-full px-4 font-semibold text-muted hover:text-ink">إغلاق</button>
              </div>
              {audio.state === "error" && <p className="mt-3 text-sm text-red-800">تعذّر تشغيل التسجيل من موقع الناشر.</p>}
            </div>
          </div>
        );
      })()}
    </div>
  );
}

/** يمرّر الصفحة إلى الكلمة إن خرجت عن الشاشة أو غطّاها شريط التسميع */
function keepVisible(word: number) {
  const box = document.querySelector(`[data-r="${word}"]`)?.getBoundingClientRect();
  if (box && (box.top < 110 || box.bottom > innerHeight - 200)) window.scrollTo({ top: scrollY + box.top - innerHeight * 0.35, behavior: "smooth" });
}

const lastWords = (phrases: HeardPhrase[], count = 6) => phrases.slice(-6).map((p) => p.text).join(" ").split(/\s+/).slice(-count).join(" ");

function Summary({ results, extras, poem, revealed, total, spots, onFix, onAgain, onReset }: {
  results: WordResult[];
  extras: { after: number; text: string }[];
  poem: boolean;
  revealed: number;
  total: number;
  spots: number;
  onFix?: () => void;
  onAgain: () => void;
  onReset: () => void;
}) {
  const count = (s: WordResult["status"]) => results.filter((r) => r.status === s).length;
  const wrong = count("wrong");
  const missed = count("missed");
  const unsure = count("unsure");
  const rest = count("rest");
  const said = total - rest;
  // ما لم نتيقن منه لا يُحسب للقارئ ولا عليه
  const judged = said - unsure;
  const score = judged ? Math.floor(((judged - wrong - missed) / judged) * 100) : 0;
  const unclear = unsure > said * 0.3;
  // ما قيل قبل أول كلمة استعاذة أو بسملة في الغالب
  const added = extras.filter((e) => e.after >= 0);

  if (!said) {
    return (
      <div role="status" className="mx-auto mb-8 max-w-3xl rounded-3xl border border-gold-400 bg-gold-100 p-6 text-center">
        <p className="font-display text-2xl font-bold text-brand-900">لم نسمع شيئاً من هذا المقطع</p>
        <p className="mt-2 leading-8 text-ink/80">اقترب من الميكروفون وتأكد من المقطع المختار، ثم أعد المحاولة.</p>
        <Buttons onAgain={onAgain} onReset={onReset} />
      </div>
    );
  }
  const stat = (value: number, label: string, tone: string) => (
    <div className="rounded-2xl bg-white/10 px-2 py-3 text-center">
      <strong className={`block font-display text-3xl ${tone}`}>{formatNumber(value)}</strong>
      <span className="text-sm text-brand-100">{label}</span>
    </div>
  );
  return (
    <div role="status" className="learning-panel pop-in mx-auto mb-8 max-w-3xl rounded-3xl p-6 text-white sm:p-8">
      <p className="text-center font-display text-6xl font-bold text-gold-200">{formatNumber(score)}٪</p>
      <p className="mt-2 text-center text-lg">
        {unclear ? "لم يكن الصوت واضحاً في مواضع كثيرة. اقترب من الميكروفون وتمهّل ثم أعدها" : wrong + missed === 0 ? (unsure ? "لم نجد خطأً مؤكداً، وبقيت كلمات لم نتيقّن منها" : rest || revealed ? "ما سمّعته صحيح، بارك الله فيك" : "حفظ متقن، بارك الله فيك") : "اضغط على الكلمة الحمراء لتعرف الخطأ وتسمع صوابه"}
      </p>
      <div className="mt-5 grid grid-cols-3 gap-2 sm:gap-3">
        {stat(judged - wrong - missed, "صحيحة", "text-white")}
        {stat(wrong + missed, "خطأ", "text-red-300")}
        {stat(unsure, "لم نتيقّن منها", "text-gold-200")}
      </div>
      <div className="mt-4 space-y-1 text-center text-sm leading-7 text-brand-100">
        {wrong + missed > 0 && <p>الأحمر: {[wrong && `${formatNumber(wrong)} مبدّلة`, missed && `${formatNumber(missed)} ساقطة`].filter(Boolean).join("، ")}.</p>}
        {unsure > 0 && <p>الذهبي المنقّط قد يكون من خطأ السماع الآلي، فلم نحسبه عليك.</p>}
        {revealed > 0 && <p>{poem ? "أبيات" : "فقرات"} استعنت بكشفها: {formatNumber(revealed)}، وهي معلّمة في النص لتراجعها.</p>}
        {added.length > 0 && <p>كلمات زائدة: {added.slice(0, 8).map((e) => `«${e.text}»`).join("، ")}{added.length > 8 ? "…" : ""}</p>}
        {rest > 0 && <p>توقفت قبل نهاية {poem ? "الأبيات المختارة" : "المقطع المختار"}، فلم نحتسب ما بعد موضعك.</p>}
      </div>
      {onFix && (
        <button type="button" onClick={onFix} className="shine-button mx-auto mt-6 flex items-center gap-2 rounded-full px-7 py-3.5 text-lg font-bold text-brand-950">
          <MicIcon width={20} height={20} /> أعد نطق المواضع ({formatNumber(spots)})
        </button>
      )}
      <Buttons onAgain={onAgain} onReset={onReset} dark quiet={Boolean(onFix)} />
    </div>
  );
}

function Buttons({ onAgain, onReset, dark = false, quiet = false }: { onAgain: () => void; onReset: () => void; dark?: boolean; quiet?: boolean }) {
  const plain = `border transition ${dark ? "border-gold-400/60 text-white hover:bg-white/10" : "border-gold-400 text-brand-900 hover:bg-white"}`;
  return (
    <div className="mt-6 flex flex-wrap justify-center gap-3">
      <button type="button" onClick={onAgain} className={`flex items-center gap-2 rounded-full px-6 py-3 ${quiet ? `${plain} font-semibold` : "shine-button font-bold text-brand-950"}`}><RepeatIcon width={18} height={18} /> سمّع مرة أخرى</button>
      <button type="button" onClick={onReset} className={`rounded-full px-6 py-3 font-semibold ${plain}`}>اختر مقطعاً آخر</button>
    </div>
  );
}
