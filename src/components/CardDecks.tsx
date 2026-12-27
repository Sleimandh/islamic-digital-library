"use client";

import { useState } from "react";
import { FlipCards } from "@/components/FlipCards";
import { formatNumber } from "@/lib/arabic";
import { splitParts } from "@/lib/learning";
import type { LearningCard } from "@/lib/types";

/** بطاقات مستوى واحد؛ إن كثرت قُسمت مجموعات يختار منها الزائر. */
export function CardDecks({ cards }: { cards: LearningCard[] }) {
  const [deck, setDeck] = useState(0);
  const decks = splitParts(cards);
  return (
    <div>
      {decks.length > 1 && (
        <div role="group" aria-label="مجموعات البطاقات" className="mb-6 flex flex-wrap justify-center gap-2">
          {decks.map((d, i) => (
            <button key={i} type="button" aria-pressed={i === deck} onClick={() => setDeck(i)}
              className={`rounded-full border px-4 py-2 text-sm font-semibold transition ${i === deck ? "border-gold-400 bg-gold-400 text-brand-950" : "border-gold-400 bg-white text-brand-900 hover:bg-brand-50"}`}>
              المجموعة {formatNumber(i + 1)} <span className="font-normal opacity-75">({formatNumber(d.length)})</span>
            </button>
          ))}
        </div>
      )}
      <FlipCards key={deck} cards={decks[deck]} />
    </div>
  );
}
