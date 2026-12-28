"use client";

import type { ReactNode } from "react";
import { toArabicDigits } from "@/lib/arabic";
import type { FlatLine, FlatWord } from "@/lib/matn-layout";

/** سطور المتن: البيت شطران متقابلان (متتابعان على الجوال)، والمنثور فقرات. وما قبل المنظومة من نثر فقرة. شكل الكلمة نفسها يحدده renderWord. */
export function MatnLines({ lines, poem, renderWord }: { lines: FlatLine[]; poem: boolean; renderWord: (w: FlatWord) => ReactNode }) {
  return (
    <ol className="space-y-1 sm:space-y-2">
      {lines.map((l) => (
        <li key={l.i} data-line={l.i} className="matn-line relative rounded-2xl px-3 py-2 sm:px-5 sm:py-3">
          {poem && l.number ? (
            <div className="flex items-center gap-3 sm:gap-5">
              <LineNumber n={l.number} />
              <div className="grid flex-1 gap-x-10 md:grid-cols-2">
                {l.parts.map((part, p) => (
                  <p key={p} className={p === 1 ? "ps-6 md:ps-0" : ""}>{part.map(renderWord)}</p>
                ))}
                {l.end <= l.start && <p className="font-sans text-xs text-muted md:col-span-2">هذا البيت في المطبوع، ولم يُقرأ في التسجيل.</p>}
              </div>
            </div>
          ) : (
            <p>{l.parts[0].map(renderWord)}</p>
          )}
        </li>
      ))}
    </ol>
  );
}

function LineNumber({ n }: { n: number }) {
  return (
    <span aria-hidden className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-gold-400 font-sans text-xs font-semibold text-gold-700">
      {toArabicDigits(n)}
    </span>
  );
}
