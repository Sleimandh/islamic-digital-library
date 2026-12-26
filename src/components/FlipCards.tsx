"use client";

import { useState } from "react";
import { ChevronLeft, ChevronRight } from "@/components/icons";
import { formatNumber } from "@/lib/arabic";
import type { LearningCard } from "@/lib/types";

const nav = "inline-flex items-center gap-2 rounded-full border border-gold-400 bg-white px-5 py-3 font-semibold text-brand-900 transition hover:bg-brand-50 active:scale-[0.97] disabled:opacity-40";
const face = "flip-card-face flex min-h-72 flex-col items-center justify-center rounded-3xl border px-6 py-12 text-center shadow-lg sm:min-h-80 sm:px-12";

/** بطاقات تُقلب: الوجه سؤال أو مصطلح، والظهر جوابه. */
export function FlipCards({ cards }: { cards: LearningCard[] }) {
  const [order, setOrder] = useState(cards);
  const [at, setAt] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const card = order[at];

  function go(i: number) {
    setAt(i);
    setFlipped(false);
  }
  function shuffle() {
    const next = [...order];
    for (let i = next.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [next[i], next[j]] = [next[j], next[i]];
    }
    setOrder(next);
    go(0);
  }

  // القص الأفقي يمنع تمدد صفحة الجوال لحظة دخول البطاقة من الجانب
  return (
    <div className="-mx-4 overflow-x-clip px-4">
      <div className="mb-4 flex items-center justify-between text-sm">
        <p className="font-semibold text-muted" aria-live="polite">البطاقة {formatNumber(at + 1)} من {formatNumber(order.length)}</p>
        {order.length > 1 && <button type="button" onClick={shuffle} className="font-semibold text-brand-700 hover:text-gold-700">خلط البطاقات</button>}
      </div>
      <button key={card.id} type="button" onClick={() => setFlipped(!flipped)} data-flipped={flipped} className="flip-card step-in block w-full rounded-3xl">
        <span className="flip-card-inner">
          <span aria-hidden={flipped} className={`${face} border-gold-400 bg-white`}>
            <span className="whitespace-pre-line font-display text-2xl font-bold leading-relaxed text-brand-900 sm:text-4xl sm:leading-relaxed">{card.front}</span>
            <span className="mt-6 text-sm text-gold-700">اضغط لرؤية الجواب</span>
          </span>
          <span aria-hidden={!flipped} className={`${face} flip-card-back pattern-bg border-gold-400 text-white`}>
            <span className="whitespace-pre-line text-xl leading-loose sm:text-2xl sm:leading-loose">{card.back}</span>
          </span>
        </span>
      </button>
      <div className="mt-6 flex items-center justify-between gap-3">
        <button type="button" disabled={at === 0} onClick={() => go(at - 1)} className={nav}><ChevronRight /> السابقة</button>
        <button type="button" disabled={at === order.length - 1} onClick={() => go(at + 1)} className={nav}>التالية <ChevronLeft /></button>
      </div>
    </div>
  );
}
