"use client";

import { useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import { addCards, addQuestions, updateCard, updateQuestion, type ActionResult } from "@/app/admin/(dashboard)/actions";
import { Field, inputCls } from "@/components/admin/fields";
import { formatNumber } from "@/lib/arabic";
import { LEVELS, parseLevel } from "@/lib/learning";
import { parseCards, parseQuestions } from "@/lib/bulk-text";
import type { LearningCard, Level, QuestionInput, QuizQuestion } from "@/lib/types";

const submitCls = "rounded-xl bg-brand-800 px-6 py-3 font-semibold text-white hover:bg-brand-700 disabled:opacity-60";

/** حفظ مع حالة الانشغال والرسالة. onDone يُستدعى بعد نجاح الحفظ. */
function useSave() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  async function save(fn: () => Promise<ActionResult>, okText: string, onDone: () => void) {
    setBusy(true);
    setMsg(null);
    try {
      const r = await fn();
      if (!r.ok) throw new Error(r.error);
      setMsg({ ok: true, text: okText });
      onDone();
      router.refresh();
    } catch (err) {
      setMsg({ ok: false, text: err instanceof Error ? err.message : "حدث خطأ غير متوقع" });
    } finally {
      setBusy(false);
    }
  }
  const status = msg && <p role="status" className={`rounded-lg p-3 text-sm ${msg.ok ? "bg-brand-50 text-brand-800" : "bg-red-50 text-red-700"}`}>{msg.text}</p>;
  return { busy, save, status, router };
}

/** تبويبا «إضافة واحدة» و«لصق مجموعة». */
function AddTabs({ single, bulk, singleLabel, bulkLabel }: { single: ReactNode; bulk: ReactNode; singleLabel: string; bulkLabel: string }) {
  const [mode, setMode] = useState<"single" | "bulk">("single");
  return (
    <div className="rounded-2xl border border-gold-200 bg-white p-5 sm:p-6">
      <div className="mb-5 grid max-w-md grid-cols-2 gap-1 rounded-xl bg-brand-50 p-1 text-sm font-semibold">
        {([["single", singleLabel], ["bulk", bulkLabel]] as const).map(([m, label]) => (
          <button key={m} type="button" aria-pressed={mode === m} onClick={() => setMode(m)}
            className={`rounded-lg px-3 py-2 ${mode === m ? "bg-white text-brand-900 shadow-sm" : "text-brand-700 hover:text-brand-900"}`}>{label}</button>
        ))}
      </div>
      <div hidden={mode !== "single"}>{single}</div>
      <div hidden={mode !== "bulk"}>{bulk}</div>
    </div>
  );
}

/** لصق عدة عناصر دفعة واحدة، مع عدّ ما قُرئ وبيان الأخطاء قبل الحفظ. */
function BulkForm<T>({ parse, onSave, help, example, unit }: {
  parse: (text: string) => { items: T[]; errors: string[] };
  onSave: (items: T[]) => Promise<ActionResult>;
  help: ReactNode; example: string; unit: string;
}) {
  const [text, setText] = useState("");
  const { busy, save, status } = useSave();
  const { items, errors } = parse(text);
  return (
    <div className="space-y-4">
      <div className="text-sm leading-7 text-muted">{help}</div>
      <pre className="whitespace-pre-wrap rounded-lg bg-paper p-3 font-sans text-sm leading-7 text-ink">{example}</pre>
      <textarea aria-label="النص الملصق" value={text} onChange={(e) => setText(e.target.value)} rows={12} placeholder="الصق هنا…" className={`${inputCls} leading-7`} />
      {errors.length > 0 && <ul className="space-y-1 rounded-lg bg-red-50 p-3 text-sm text-red-700">{errors.slice(0, 10).map((e) => <li key={e}>{e}</li>)}{errors.length > 10 && <li>وغيرها ({formatNumber(errors.length)} أخطاء)</li>}</ul>}
      <div className="flex flex-wrap items-center gap-3">
        <button type="button" disabled={busy || !items.length || errors.length > 0} className={submitCls}
          onClick={() => save(() => onSave(items), `تمت الإضافة: ${formatNumber(items.length)} ${unit}.`, () => setText(""))}>
          {busy ? "جارٍ الحفظ…" : items.length ? `إضافة ${formatNumber(items.length)} ${unit}` : "إضافة"}
        </button>
        {status}
      </div>
    </div>
  );
}

function OrderField({ value }: { value: number }) {
  return <Field label="الترتيب" hint="الأصغر يظهر أولاً" className="max-w-40"><input name="sort_order" type="number" defaultValue={value} className={inputCls} /></Field>;
}

// ---------------------------------------------------------------- الأسئلة
export function QuestionEditor({ categoryId, test, editing, listHref }: { categoryId: number; test: number; editing?: QuizQuestion; listHref: string }) {
  const single = <QuestionForm categoryId={categoryId} test={test} editing={editing} listHref={listHref} />;
  if (editing) return <div className="rounded-2xl border border-gold-200 bg-white p-5 sm:p-6">{single}</div>;
  return (
    <AddTabs singleLabel="سؤال واحد" bulkLabel="لصق عدة أسئلة" single={single} bulk={
      <BulkForm<QuestionInput>
        parse={parseQuestions}
        onSave={(items) => addQuestions(categoryId, test, items)}
        unit="سؤال"
        help="اترك سطراً فارغاً بين كل سؤال وآخر. السطر الأول نص السؤال، ثم كل خيار في سطر، وضع علامة * قبل الجواب الصحيح. ويمكن إضافة سطر يبدأ بـ«الشرح:»."
        example={"نص السؤال الأول؟\nالخيار الأول\n* الخيار الصحيح\nالخيار الثالث\nالشرح: توضيح اختياري\n\nنص السؤال الثاني؟\n* الخيار الصحيح\nخيار آخر"}
      />
    } />
  );
}

function QuestionForm({ categoryId, test, editing, listHref }: { categoryId: number; test: number; editing?: QuizQuestion; listHref: string }) {
  const { busy, save, status, router } = useSave();
  const [question, setQuestion] = useState(editing?.question ?? "");
  const [options, setOptions] = useState(editing?.options ?? ["", "", "", ""]);
  const [correct, setCorrect] = useState<number | null>(editing?.correct_index ?? null);
  const [explanation, setExplanation] = useState(editing?.explanation ?? "");

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    // الخيارات الفارغة تُهمل، مع نقل موضع الجواب الصحيح
    const kept = options.map((o, i) => ({ o: o.trim(), i })).filter((x) => x.o);
    const input = { question, options: kept.map((x) => x.o), correct_index: kept.findIndex((x) => x.i === correct), explanation };
    if (editing) {
      const order = Number(new FormData(e.currentTarget).get("sort_order"));
      save(() => updateQuestion(editing.id, input, order), "تم الحفظ.", () => router.push(listHref));
    } else {
      save(() => addQuestions(categoryId, test, [input]), "تمت إضافة السؤال.", () => {
        setQuestion("");
        setOptions(options.map(() => ""));
        setCorrect(null);
        setExplanation("");
      });
    }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <Field label="السؤال *"><textarea required rows={2} maxLength={1000} value={question} onChange={(e) => setQuestion(e.target.value)} className={`${inputCls} font-display text-lg`} /></Field>
      <fieldset>
        <legend className="mb-2 text-sm font-medium">الخيارات * <span className="font-normal text-muted">(حدّد الدائرة بجانب الجواب الصحيح)</span></legend>
        <div className="space-y-2">
          {options.map((o, i) => (
            <div key={i} className="flex items-center gap-3">
              <input type="radio" name="correct" required checked={correct === i} onChange={() => setCorrect(i)} aria-label={`الخيار ${i + 1} هو الصحيح`} className="h-5 w-5 shrink-0 accent-brand-700" />
              <input value={o} onChange={(e) => setOptions(options.map((v, k) => (k === i ? e.target.value : v)))} aria-label={`الخيار ${i + 1}`} placeholder={`الخيار ${formatNumber(i + 1)}`} className={`${inputCls} ${correct === i ? "border-brand-600 bg-brand-50" : ""}`} />
            </div>
          ))}
        </div>
        {options.length < 6 && <button type="button" onClick={() => setOptions([...options, ""])} className="mt-2 text-sm font-semibold text-brand-700 hover:underline">+ خيار آخر</button>}
      </fieldset>
      <Field label="شرح الجواب" hint="اختياري، يظهر للزائر فور إجابته عن السؤال"><textarea rows={2} maxLength={2000} value={explanation} onChange={(e) => setExplanation(e.target.value)} className={inputCls} /></Field>
      {editing && <OrderField value={editing.sort_order} />}
      <div className="flex flex-wrap items-center gap-3">
        <button disabled={busy} className={submitCls}>{busy ? "جارٍ الحفظ…" : editing ? "حفظ التعديلات" : "إضافة السؤال"}</button>
        {status}
      </div>
    </form>
  );
}

// ---------------------------------------------------------------- البطاقات
export function CardEditor({ categoryId, level: initial, editing, listHref }: { categoryId: number; level: Level | null; editing?: LearningCard; listHref: string }) {
  const { busy, save, status, router } = useSave();
  const [level, setLevel] = useState<Level | null>(editing ? editing.level : initial);
  const [front, setFront] = useState(editing?.front ?? "");
  const [back, setBack] = useState(editing?.back ?? "");

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (editing) {
      const order = Number(new FormData(e.currentTarget).get("sort_order"));
      save(() => updateCard(editing.id, level, { front, back }, order), "تم الحفظ.", () => router.push(listHref));
    } else {
      save(() => addCards(categoryId, level, [{ front, back }]), "تمت إضافة البطاقة.", () => { setFront(""); setBack(""); });
    }
  }

  const levelField = (
    <Field label="المستوى" hint="تظهر البطاقة في صفحة مستواها" className="mb-4 max-w-xs">
      <select value={level ?? ""} onChange={(e) => setLevel(parseLevel(e.target.value))} className={inputCls}>
        <option value="">عامة (كل المستويات)</option>
        {LEVELS.map((l) => <option key={l.level} value={l.level}>{l.name}</option>)}
      </select>
    </Field>
  );
  const single = (
    <form onSubmit={onSubmit} className="space-y-4">
      <Field label="وجه البطاقة *" hint="السؤال أو المصطلح"><textarea required rows={2} maxLength={500} value={front} onChange={(e) => setFront(e.target.value)} className={`${inputCls} font-display text-lg`} /></Field>
      <Field label="ظهر البطاقة *" hint="الجواب أو التعريف"><textarea required rows={4} maxLength={2000} value={back} onChange={(e) => setBack(e.target.value)} className={inputCls} /></Field>
      {editing && <OrderField value={editing.sort_order} />}
      <div className="flex flex-wrap items-center gap-3">
        <button disabled={busy} className={submitCls}>{busy ? "جارٍ الحفظ…" : editing ? "حفظ التعديلات" : "إضافة البطاقة"}</button>
        {status}
      </div>
    </form>
  );
  if (editing) return <div className="rounded-2xl border border-gold-200 bg-white p-5 sm:p-6">{levelField}{single}</div>;
  return (
    <AddTabs singleLabel="بطاقة واحدة" bulkLabel="لصق عدة بطاقات" single={<>{levelField}{single}</>} bulk={<>
      {levelField}
      <BulkForm
        parse={parseCards}
        onSave={(items) => addCards(categoryId, level, items)}
        unit="بطاقة"
        help="اترك سطراً فارغاً بين كل بطاقة وأخرى. السطر الأول وجه البطاقة، وما بعده ظهرها."
        example={"السؤال أو المصطلح الأول\nالجواب أو التعريف\n\nالسؤال أو المصطلح الثاني\nالجواب أو التعريف"}
      />
    </>} />
  );
}
