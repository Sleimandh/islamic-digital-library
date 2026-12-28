"use client";

import type { MouseEvent, ReactNode } from "react";
import { EyeIcon } from "@/components/icons";
import { toArabicDigits } from "@/lib/arabic";
import type { FlatLine, FlatWord } from "@/lib/matn-layout";

/** سطور المتن: البيت شطران متقابلان (متتابعان على الجوال)، والمنثور فقرات. وما قبل المنظومة من نثر فقرة. شكل الكلمة نفسها يحدده renderWord. */
export function MatnLines({ lines, poem, renderWord, onPress, note }: {
  lines: FlatLine[];
  poem: boolean;
  renderWord: (w: FlatWord) => ReactNode;
  /** الضغط على السطر: يصل رقم أقرب كلمة إلى موضع الضغط */
  onPress?: (word: number) => void;
  note?: (l: FlatLine) => string | undefined;
}) {
  const noteOf = (l: FlatLine) => {
    const text = note?.(l);
    return text && <p className="mt-1 flex items-center gap-1.5 font-sans text-xs leading-6 text-gold-700 md:col-span-2"><EyeIcon width={14} height={14} /> {text}</p>;
  };
  return (
    <ol className="space-y-1 sm:space-y-2">
      {lines.map((l) => (
        <li key={l.i} data-line={l.i} onClick={onPress && ((e) => onPress(nearestWord(e, l)))} className={`matn-line relative rounded-2xl px-3 py-2 sm:px-5 sm:py-3 ${onPress ? "cursor-pointer select-none" : ""}`}>
          {poem && l.number ? (
            <div className="flex items-center gap-3 sm:gap-5">
              <LineNumber n={l.number} />
              <div className="grid flex-1 gap-x-10 md:grid-cols-2">
                {l.parts.map((part, p) => (
                  <p key={p} className={p === 1 ? "ps-6 md:ps-0" : ""}>{part.map(renderWord)}</p>
                ))}
                {noteOf(l)}
                {l.end <= l.start && <p className="font-sans text-xs text-muted md:col-span-2">هذا البيت في المطبوع، ولم يُقرأ في التسجيل.</p>}
              </div>
            </div>
          ) : (
            <>
              <p>{l.parts[0].map(renderWord)}</p>
              {noteOf(l)}
            </>
          )}
        </li>
      ))}
    </ol>
  );
}

/** الكلمة المضغوطة، أو أقربها إن وقع الإصبع بين الكلمات */
function nearestWord(e: MouseEvent<HTMLElement>, line: FlatLine): number {
  let best = line.first;
  let least = Infinity;
  for (const el of e.currentTarget.querySelectorAll<HTMLElement>("[data-r]")) {
    const b = el.getBoundingClientRect();
    const dx = Math.max(b.left - e.clientX, 0, e.clientX - b.right);
    const dy = Math.max(b.top - e.clientY, 0, e.clientY - b.bottom);
    // السطر أولى من البعد الأفقي: الضغط في آخر السطر يخص السطر نفسه
    const far = dx + dy * 20;
    if (far < least) { least = far; best = Number(el.dataset.r); }
  }
  return best;
}

function LineNumber({ n }: { n: number }) {
  return (
    <span aria-hidden className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-gold-400 font-sans text-xs font-semibold text-gold-700">
      {toArabicDigits(n)}
    </span>
  );
}
