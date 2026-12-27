"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { CheckIcon, ChevronLeft, ChevronRight, CloseIcon, QuizIcon } from "@/components/icons";
import { formatNumber } from "@/lib/arabic";
import { LEVELS, levelUrl, recommendedLevel, splitParts, testUrl } from "@/lib/learning";
import type { QuizQuestion } from "@/lib/types";

type Props = {
  title: string;
  questions: QuizQuestion[];
  /** عدد أسئلة المحاولة؛ تُختار عشوائياً إن أضاف المشرف أكثر منه. */
  size?: number;
  /** يقسم الأسئلة الكثيرة أجزاءً يختار منها الزائر. */
  split?: boolean;
  /** الاختبار التمهيدي لقسم تعلّم: يقترح مستوى في النتيجة. */
  placementSlug?: string;
  back: { href: string; label: string };
};

const LETTERS = ["أ", "ب", "ج", "د", "هـ", "و"];
const primary = "inline-flex items-center justify-center gap-2 rounded-full bg-brand-800 px-7 py-3 font-bold text-white transition hover:bg-brand-700 active:scale-[0.97] disabled:opacity-40";
const secondary = "inline-flex items-center justify-center gap-2 rounded-full border border-gold-400 bg-white px-6 py-3 font-semibold text-brand-900 transition hover:bg-brand-50 active:scale-[0.97] disabled:opacity-40";

/** عينة عشوائية تحافظ على ترتيب المشرف. */
function sample<T>(list: T[], n: number): T[] {
  if (list.length <= n) return list;
  const idx = list.map((_, i) => i);
  for (let i = 0; i < n; i++) {
    const j = i + Math.floor(Math.random() * (idx.length - i));
    [idx[i], idx[j]] = [idx[j], idx[i]];
  }
  return idx.slice(0, n).sort((a, b) => a - b).map((i) => list[i]);
}

export function Quiz({ title, questions, size, split, placementSlug, back }: Props) {
  const parts = split ? splitParts(questions) : [questions];
  const [part, setPart] = useState(0);
  const [run, setRun] = useState<QuizQuestion[] | null>(null);
  const [answers, setAnswers] = useState<(number | null)[]>([]);
  const [at, setAt] = useState(0);
  const [done, setDone] = useState(false);
  const top = useRef<HTMLDivElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const feedback = useRef<HTMLDivElement>(null);
  const count = Math.min(size ?? questions.length, questions.length);

  // بعد كل انتقال: التركيز على السؤال الجديد (لقارئات الشاشة) وإظهاره من أوله
  useEffect(() => {
    if (!run) return;
    heading.current?.focus({ preventScroll: true });
    if (top.current && top.current.getBoundingClientRect().top < 0) top.current.scrollIntoView({ block: "start", behavior: "instant" });
  }, [run, at, done]);

  function start(p: number) {
    const picked = sample(parts[p], size ?? parts[p].length);
    setPart(p);
    setRun(picked);
    setAnswers(picked.map(() => null));
    setAt(0);
    setDone(false);
  }

  // الإجابة الأولى نهائية، ثم يظهر الشرح (على الجوال قد يكون أسفل الشاشة)
  function choose(option: number) {
    if (answers[at] !== null) return;
    setAnswers((a) => a.map((v, k) => (k === at ? option : v)));
    requestAnimationFrame(() => feedback.current?.scrollIntoView({ block: "nearest", behavior: "smooth" }));
  }

  if (!run) {
    return (
      <div className="rounded-3xl border border-gold-400 bg-white px-6 py-12 text-center shadow-sm">
        <span className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-brand-800 text-gold-200"><QuizIcon width={40} height={40} /></span>
        <h2 className="mt-5 font-display text-3xl font-bold text-brand-900">{title}</h2>
        <p className="mt-3 leading-8 text-muted">عدد الأسئلة: {formatNumber(count)} · اختيار من متعدد<br />يظهر الجواب الصحيح وشرحه بعد كل إجابة، والنتيجة في النهاية.</p>
        {parts.length > 1 ? (
          <ul className="mx-auto mt-7 grid max-w-xl gap-3 sm:grid-cols-3">
            {parts.map((list, p) => (
              <li key={p}>
                <button type="button" onClick={() => start(p)} className="shine-button w-full rounded-2xl px-4 py-3.5 text-brand-950">
                  <span className="block text-lg font-bold">ابدأ الجزء {formatNumber(p + 1)}</span>
                  <span className="block text-sm">{formatNumber(list.length)} سؤالاً</span>
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <button type="button" onClick={() => start(0)} className="shine-button mt-7 rounded-full px-10 py-3.5 text-lg font-bold text-brand-950">ابدأ الاختبار</button>
        )}
      </div>
    );
  }

  if (done) {
    const correct = run.filter((q, i) => answers[i] === q.correct_index).length;
    return (
      <div ref={top} className="scroll-mt-24">
        <Result correct={correct} total={run.length} placementSlug={placementSlug} back={back} onRetry={() => start(part)} heading={heading} inParts={parts.length > 1}
          next={part + 1 < parts.length ? { label: `الجزء ${formatNumber(part + 2)}`, onStart: () => start(part + 1) } : undefined} />
        <h3 className="mb-5 mt-12 font-display text-2xl font-bold text-brand-900">مراجعة الإجابات</h3>
        <ol className="space-y-4">
          {run.map((q, i) => <Review key={q.id} q={q} n={i + 1} answer={answers[i]} />)}
        </ol>
      </div>
    );
  }

  const q = run[at];
  const last = at === run.length - 1;
  const answer = answers[at];
  const missing = answers.filter((a) => a === null).length;
  return (
    <div ref={top} className="scroll-mt-24 overflow-hidden rounded-3xl border border-gold-400 bg-white shadow-sm">
      <div className="border-b border-gold-100 px-5 py-4 sm:px-8">
        <p className="mb-2 text-sm font-semibold text-muted">{parts.length > 1 && `الجزء ${formatNumber(part + 1)} · `}السؤال {formatNumber(at + 1)} من {formatNumber(run.length)}</p>
        <div className="h-2 overflow-hidden rounded-full bg-brand-100">
          <div className="bar-fill h-full bg-gradient-to-l from-brand-600 to-gold-500" style={{ transform: `scaleX(${(at + 1) / run.length})` }} />
        </div>
      </div>
      <div key={q.id} className="step-in px-5 py-6 sm:px-8 sm:py-8">
        <h2 ref={heading} tabIndex={-1} id="quiz-question" className="whitespace-pre-line font-display text-2xl font-bold leading-relaxed text-brand-900 outline-none sm:text-3xl sm:leading-relaxed">{q.question}</h2>
        <div role="group" aria-labelledby="quiz-question" className="mt-6 space-y-3">
          {q.options.map((o, i) => (
            <Option key={i} letter={LETTERS[i]} text={o} chosen={answer === i} state={answer === null ? "open" : i === q.correct_index ? "right" : i === answer ? "wrong" : "other"}
              onChoose={() => choose(i)} />
          ))}
        </div>
        <div ref={feedback} aria-live="polite" className="scroll-mb-24">{answer !== null && <Feedback q={q} right={answer === q.correct_index} />}</div>
      </div>
      <div className="flex items-center justify-between gap-3 border-t border-gold-100 px-5 py-4 sm:px-8">
        <button type="button" disabled={at === 0} onClick={() => setAt(at - 1)} className={secondary}><ChevronRight /> السابق</button>
        {last
          ? <button type="button" disabled={missing > 0} onClick={() => setDone(true)} className={primary}>إظهار النتيجة</button>
          : <button type="button" disabled={answer === null} onClick={() => setAt(at + 1)} className={primary}>التالي <ChevronLeft /></button>}
      </div>
    </div>
  );
}

const OPTION_STYLE = {
  open: "border-gold-200 hover:border-gold-400",
  right: "border-brand-600 bg-brand-50 font-semibold",
  wrong: "border-red-600 bg-red-50",
  other: "border-gold-100 text-muted",
};
const LETTER_STYLE = {
  open: "bg-gold-100 text-gold-700",
  right: "bg-brand-600 text-white",
  wrong: "bg-red-600 text-white",
  other: "bg-gold-100 text-gold-700",
};

/** خيار واحد؛ يُقفل بعد الإجابة ويُلوَّن الصحيح والخاطئ. */
function Option({ letter, text, chosen, state, onChoose }: { letter: string; text: string; chosen: boolean; state: keyof typeof OPTION_STYLE; onChoose: () => void }) {
  return (
    <button type="button" aria-disabled={state !== "open"} aria-pressed={chosen} onClick={onChoose} className={`flex w-full items-center gap-3 rounded-2xl border-2 px-4 py-3.5 text-start text-lg transition ${OPTION_STYLE[state]}`}>
      <span aria-hidden className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full font-display font-bold transition ${LETTER_STYLE[state]}`}>
        {state === "right" ? <CheckIcon width={18} height={18} strokeWidth={3} /> : state === "wrong" ? <CloseIcon width={18} height={18} strokeWidth={3} /> : letter}
      </span>
      <span>{text}</span>
    </button>
  );
}

/** يظهر فور الإجابة: هل أصاب، وما الصواب، ولماذا. */
function Feedback({ q, right }: { q: QuizQuestion; right: boolean }) {
  return (
    <div className={`step-in mt-6 rounded-2xl border-s-4 bg-paper p-5 ${right ? "border-brand-600" : "border-red-600"}`}>
      <p className={`font-display text-xl font-bold ${right ? "text-brand-700" : "text-red-700"}`}>{right ? "إجابة صحيحة" : "إجابة غير صحيحة"}</p>
      {!right && <p className="mt-1 font-semibold leading-8 text-brand-900">الجواب الصحيح: {q.options[q.correct_index]}</p>}
      {q.explanation && <p className="mt-2 whitespace-pre-line leading-8 text-ink">{q.explanation}</p>}
    </div>
  );
}

function Result({ correct, total, placementSlug, back, onRetry, inParts, next, heading }: {
  correct: number; total: number; placementSlug?: string; back: Props["back"]; onRetry: () => void; inParts: boolean; next?: { label: string; onStart: () => void }; heading: React.Ref<HTMLHeadingElement>;
}) {
  const pct = Math.round((correct / total) * 100);
  const level = placementSlug ? LEVELS[recommendedLevel(correct, total) - 1] : null;
  const verdict = pct >= 85 ? "ممتاز، بارك الله فيك" : pct >= 65 ? "جيد جداً، واصل الطلب" : pct >= 40 ? "بداية طيبة، راجع وأعد المحاولة" : "لا بأس، فالعلم بالتعلّم";
  const r = 52;
  const len = 2 * Math.PI * r;
  return (
    <div className="pop-in learning-panel rounded-3xl px-6 py-10 text-center text-white">
      <div className="relative mx-auto h-40 w-40">
        <svg viewBox="0 0 120 120" className="h-full w-full -rotate-90" aria-hidden>
          <circle cx="60" cy="60" r={r} fill="none" stroke="rgba(255,255,255,.15)" strokeWidth="9" />
          <circle cx="60" cy="60" r={r} fill="none" stroke="var(--color-gold-400)" strokeWidth="9" strokeLinecap="round" strokeDasharray={`${(len * pct) / 100} ${len}`} opacity={pct ? 1 : 0} />
        </svg>
        <span className="absolute inset-0 flex items-center justify-center font-display text-4xl font-bold">{formatNumber(pct)}٪</span>
      </div>
      <h2 ref={heading} tabIndex={-1} className="mt-5 font-display text-3xl font-bold outline-none">أجبت عن {formatNumber(correct)} من {formatNumber(total)} إجابة صحيحة</h2>
      {!level && <p className="mt-2 text-brand-100/90">{verdict}</p>}
      {level && placementSlug && (
        <div className="mx-auto mt-6 max-w-md rounded-2xl border border-gold-400/50 bg-black/15 p-5">
          <p className="text-sm text-gold-200">المستوى المناسب لك</p>
          <p className="mt-1 font-display text-3xl font-bold">{level.name} · {level.label}</p>
          <div className="mt-4 flex flex-wrap justify-center gap-3">
            <Link href={levelUrl(placementSlug, level.level)} className="shine-button rounded-full px-6 py-2.5 font-bold text-brand-950">ابدأ الدراسة</Link>
            <Link href={testUrl(placementSlug, level.level)} className="rounded-full border border-gold-400 px-6 py-2.5 font-semibold hover:bg-white/10">اختبار المستوى</Link>
          </div>
        </div>
      )}
      <div className="mt-7 flex flex-wrap justify-center gap-3">
        {next && <button type="button" onClick={next.onStart} className="shine-button rounded-full px-6 py-3 font-bold text-brand-950">ابدأ {next.label}</button>}
        <button type="button" onClick={onRetry} className={secondary}>إعادة {inParts ? "هذا الجزء" : "الاختبار"}</button>
        <Link href={back.href} className="inline-flex items-center rounded-full border border-white/30 px-6 py-3 font-semibold hover:bg-white/10">{back.label}</Link>
      </div>
    </div>
  );
}

function Review({ q, n, answer }: { q: QuizQuestion; n: number; answer: number | null }) {
  const right = answer === q.correct_index;
  return (
    <li className="rounded-2xl border border-gold-200 bg-white p-5">
      <div className="flex items-start gap-3">
        <span className={`mt-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-white ${right ? "bg-brand-600" : "bg-red-600"}`}>
          {right ? <CheckIcon width={16} height={16} strokeWidth={3} /> : <CloseIcon width={16} height={16} strokeWidth={3} />}
          <span className="sr-only">{right ? "إجابة صحيحة" : "إجابة خاطئة"}</span>
        </span>
        <div className="min-w-0 flex-1">
          <p className="whitespace-pre-line font-display text-lg font-bold leading-8 text-brand-900">{formatNumber(n)}. {q.question}</p>
          {!right && answer !== null && <p className="mt-2 text-red-700">إجابتك: {q.options[answer]}</p>}
          <p className="mt-1 font-semibold text-brand-700">الجواب الصحيح: {q.options[q.correct_index]}</p>
          {q.explanation && <p className="mt-2 whitespace-pre-line rounded-xl bg-paper p-3 text-sm leading-7 text-ink">{q.explanation}</p>}
        </div>
      </div>
    </li>
  );
}
