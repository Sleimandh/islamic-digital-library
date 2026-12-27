"use client";

import { useState } from "react";
import { CardDecks } from "@/components/CardDecks";
import { FlipCards } from "@/components/FlipCards";
import { formatNumber } from "@/lib/arabic";
import { LEVELS } from "@/lib/learning";
import type { LearningCard } from "@/lib/types";

/** بطاقات القسم مع اختيار المستوى: الكل، أو مستوى واحد. */
export function LevelCards({ cards }: { cards: LearningCard[] }) {
  const [level, setLevel] = useState(0);
  const tabs = [
    { level: 0, name: "كل المستويات", count: cards.length },
    ...LEVELS.map((l) => ({ level: l.level, name: l.name, count: cards.filter((c) => c.level === l.level).length })),
  ];
  return (
    <div>
      {cards.some((c) => c.level) && (
        <div role="group" aria-label="مستوى البطاقات" className="mb-6 grid grid-cols-2 gap-2 rounded-2xl border border-gold-200 bg-white p-1.5 text-center sm:grid-cols-4">
          {tabs.map((t) => (
            <button key={t.level} type="button" disabled={!t.count} aria-pressed={t.level === level} onClick={() => setLevel(t.level)}
              className={`rounded-xl px-2 py-2.5 transition ${t.level === level ? "bg-brand-800 text-white" : "text-brand-900 enabled:hover:bg-brand-50 disabled:opacity-50"}`}>
              <span className="block font-display font-bold">{t.name}</span>
              <span className="block text-xs opacity-75">{t.count ? `${formatNumber(t.count)} بطاقة` : "قريباً"}</span>
            </button>
          ))}
        </div>
      )}
      {level ? <CardDecks key={level} cards={cards.filter((c) => c.level === level)} /> : <FlipCards cards={cards} />}
    </div>
  );
}
