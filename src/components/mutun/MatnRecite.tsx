"use client";

import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { MatnLines } from "@/components/mutun/MatnLines";
import { MicIcon, PlayIcon, RepeatIcon, StopIcon } from "@/components/icons";
import { formatNumber, toArabicDigits } from "@/lib/arabic";
import type { FlatWord, MatnLayout } from "@/lib/matn-layout";
import type { useMatnAudio } from "@/lib/matn-player";
import type { Matn } from "@/lib/mutun";
import { compareRecitation, reachedWord, type HeardWord, type WordResult } from "@/lib/recitation";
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
  close: "text-gold-700 underline decoration-gold-500 decoration-dotted decoration-2 underline-offset-[0.35em]",
  wrong: "text-red-700 underline decoration-red-600 decoration-2 underline-offset-[0.35em]",
  missed: "text-red-700 line-through decoration-red-600/70 decoration-2",
  rest: "text-muted/60",
};

const noSubscription = () => () => {};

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
  const [heard, setHeard] = useState<HeardWord[]>([]);
  const [accepted, setAccepted] = useState<ReadonlySet<number>>(new Set());
  const [selected, setSelected] = useState<number | null>(null);
  const [showText, setShowText] = useState(false);
  const pending = useRef<{ words: HeardWord[]; timer: number }>({ words: [], timer: 0 });
  const top = useRef<HTMLDivElement>(null);

  function bounds(i: number) {
    const inSection = i < 0 ? lines : sections[i].lines;
    return { from: inSection[0].i, to: inSection[inSection.length - 1].i };
  }

  const speech = useSpeech((next) => {
    // نتائج المتصفح تتوالى بسرعة، والمقارنة تكفي مرات قليلة في الثانية
    const p = pending.current;
    p.words = next;
    if (!p.timer) p.timer = window.setTimeout(() => { p.timer = 0; setHeard(p.words); }, 220);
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
    setHeard([]);
    pending.current.words = [];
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
    setSelected(null);
    setPhase("setup");
  };

  // أبقِ موضع القارئ ظاهراً وهو يسمّع
  useEffect(() => {
    if (!listening || reached < 0) return;
    const box = document.querySelector(`[data-r="${first + reached}"]`)?.getBoundingClientRect();
    if (box && (box.top < 110 || box.bottom > innerHeight - 200)) window.scrollTo({ top: scrollY + box.top - innerHeight * 0.35, behavior: "smooth" });
  }, [first, listening, reached]);

  const status = (i: number): WordResult => {
    const result = checked.words[i - first];
    return accepted.has(i) && result.status !== "rest" ? { status: "ok" } : result;
  };

  const renderWord = (w: FlatWord) => {
    if (finished) {
      const s = status(w.i);
      const mistake = s.status !== "ok" && s.status !== "rest";
      return (
        <span key={w.i}>
          {mistake
            ? <button type="button" data-r={w.i} onClick={() => setSelected(w.i)} aria-label={`${w.text}: ${s.status === "missed" ? "سقطت" : "تحتاج مراجعة"}`} className={`rounded-lg px-0.5 transition hover:bg-gold-100 ${selected === w.i ? "bg-gold-200" : ""} ${LOOK[s.status]}`}>{w.text}</button>
            : <span data-r={w.i} className={LOOK[s.status]}>{w.text}</span>}{" "}
        </span>
      );
    }
    const done = phase === "listening" && w.i - first <= reached;
    const s = done ? status(w.i).status : "rest";
    const look = done ? LOOK[s] : showText ? "" : "mw-veiled";
    return <span key={w.i}><span data-r={w.i} className={`mw !cursor-default ${look}`}>{w.text}</span>{" "}</span>;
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
    return `${toArabicDigits(i + 1)}. ${text}…`;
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
            تظهر الكلمات كلما نطقتها، والأحمر موضع خطأ أو سقط. التصحيح للكلمات لا للتشكيل ومخارج الحروف، وقد يخطئ السماع الآلي أحياناً، فلا يغني عن التسميع على شيخ.
            يحوّل متصفحك صوتك إلى كلمات عبر خدمته (Google أو Apple)، ولا يحفظ موقعنا صوتك.
          </p>
        </div>
      )}

      {speech.error && <p role="alert" className="mx-auto mb-6 max-w-3xl rounded-2xl border border-red-300 bg-red-50 px-5 py-4 leading-8 text-red-900">{ERRORS[speech.error]}</p>}

      {finished && <Summary results={checked.words.map((_, k) => status(first + k))} extras={checked.extras} poem={poem} total={expected.length} onAgain={start} onReset={reset} />}

      <div className="matn rounded-3xl border border-gold-200 bg-white px-1 py-5 font-display text-2xl sm:px-5 sm:py-8 sm:text-3xl">
        <MatnLines lines={chosen} poem={poem} renderWord={renderWord} />
      </div>

      {listening && (
        <div className="fixed inset-x-0 bottom-0 z-30 px-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] sm:px-4 sm:pb-4">
          <div className="learning-panel mx-auto flex max-w-3xl items-center gap-4 rounded-3xl px-5 py-4 text-white">
            <span className="mic-pulse relative isolate flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-red-700"><MicIcon width={24} height={24} /></span>
            <p aria-live="polite" className="min-w-0 flex-1">
              <span className="block text-xs text-gold-200">{heard.length ? "سمعنا" : "نسمعك الآن"}</span>
              <span className="block truncate font-display text-lg" dir="rtl">{heard.length ? heard.slice(-6).map((h) => h.text).join(" ") : "ابدأ من أول المقطع"}</span>
            </p>
            <button type="button" onClick={finish} className="flex h-12 shrink-0 items-center gap-2 rounded-full bg-gold-400 px-5 font-bold text-brand-950 transition hover:bg-gold-200 active:scale-95">
              <StopIcon width={20} height={20} /> أنهيت
            </button>
          </div>
        </div>
      )}

      {finished && selected !== null && (() => {
        const w = words[selected];
        const s = status(selected);
        const line = lines[w.line];
        return (
          <div className="fixed inset-x-0 bottom-0 z-30 px-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] sm:px-4 sm:pb-4">
            <div key={selected} role="dialog" aria-label="تفصيل الكلمة" className="pop-in mx-auto max-w-2xl rounded-3xl border border-gold-400 bg-white p-5 shadow-2xl">
              <p className="font-display text-2xl font-bold text-brand-900">{w.text}</p>
              <p className="mt-1 leading-8 text-muted">{s.status === "missed" ? "لم نسمع هذه الكلمة في تسميعك." : s.heard ? <>سمعنا مكانها: <strong className="font-display text-lg text-red-700">{s.heard}</strong></> : "احتُسبت صحيحة."}</p>
              <div className="mt-4 flex flex-wrap gap-2">
                {!audio.mismatch && (
                  <button type="button" onClick={() => audio.playRange({ start: line.start, end: line.end })} className="flex h-11 items-center gap-2 rounded-full bg-brand-800 px-5 font-semibold text-white transition hover:bg-brand-700 active:scale-95">
                    <PlayIcon width={18} height={18} /> اسمع {poem ? "البيت" : "الفقرة"}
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

function Summary({ results, extras, poem, total, onAgain, onReset }: {
  results: WordResult[];
  extras: { after: number; text: string }[];
  poem: boolean;
  total: number;
  onAgain: () => void;
  onReset: () => void;
}) {
  const count = (s: WordResult["status"]) => results.filter((r) => r.status === s).length;
  const wrong = count("wrong");
  const missed = count("missed");
  const close = count("close");
  const rest = count("rest");
  const said = total - rest;
  const score = said ? Math.floor(((said - wrong - missed) / said) * 100) : 0;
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
        {wrong + missed === 0 ? (rest ? "ما سمّعته صحيح، بارك الله فيك" : "حفظ متقن، بارك الله فيك") : "اضغط على الكلمة الحمراء لتعرف الخطأ وتسمع صوابه"}
      </p>
      <div className="mt-5 grid grid-cols-3 gap-2 sm:gap-3">
        {stat(said - wrong - missed - close, "صحيحة", "text-white")}
        {stat(wrong, "مبدّلة", "text-red-300")}
        {stat(missed, "ساقطة", "text-red-300")}
      </div>
      <div className="mt-4 space-y-1 text-center text-sm leading-7 text-brand-100">
        {close > 0 && <p>كلمات قريبة لم نتيقّن منها: {formatNumber(close)}، وهي الذهبية المنقّطة.</p>}
        {added.length > 0 && <p>كلمات زائدة: {added.slice(0, 8).map((e) => `«${e.text}»`).join("، ")}{added.length > 8 ? "…" : ""}</p>}
        {rest > 0 && <p>توقفت قبل نهاية {poem ? "الأبيات المختارة" : "المقطع المختار"}، فلم نحتسب ما بعد موضعك.</p>}
      </div>
      <Buttons onAgain={onAgain} onReset={onReset} dark />
    </div>
  );
}

function Buttons({ onAgain, onReset, dark = false }: { onAgain: () => void; onReset: () => void; dark?: boolean }) {
  return (
    <div className="mt-6 flex flex-wrap justify-center gap-3">
      <button type="button" onClick={onAgain} className="shine-button flex items-center gap-2 rounded-full px-6 py-3 font-bold text-brand-950"><RepeatIcon width={18} height={18} /> سمّع مرة أخرى</button>
      <button type="button" onClick={onReset} className={`rounded-full border px-6 py-3 font-semibold transition ${dark ? "border-gold-400/60 text-white hover:bg-white/10" : "border-gold-400 text-brand-900 hover:bg-white"}`}>اختر مقطعاً آخر</button>
    </div>
  );
}
