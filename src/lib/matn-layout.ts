import type { MatnText } from "@/lib/mutun";

export type FlatWord = { i: number; text: string; start: number; end: number; line: number; quran: boolean };
export type FlatLine = { i: number; section: number; /** رقم البيت أو الفقرة في المتن كله من 1، أو 0 لنثر في صدر منظومة */ number: number; parts: FlatWord[][]; first: number; last: number; start: number; end: number };
export type FlatSection = { i: number; title: string; lines: FlatLine[] };
export type MatnLayout = { sections: FlatSection[]; lines: FlatLine[]; words: FlatWord[] };

/** يرقّم الكلمات والأبيات تسلسلياً، ويحسب مدى كل بيت في التسجيل. */
export function layoutMatn(text: MatnText): MatnLayout {
  const poem = text.sections.some((s) => s.lines.some((parts) => parts.length > 1));
  let count = 0;
  const words: FlatWord[] = [];
  const lines: FlatLine[] = [];
  const sections = text.sections.map((s, si): FlatSection => ({
    i: si,
    title: s.title,
    lines: s.lines.map((parts) => {
      const line = lines.length;
      const first = words.length;
      let inAyah = false;
      const flat = parts.map((part) => part.map(([w, start, end]) => {
        const quran = inAyah || w.includes("﴿");
        const open = w.lastIndexOf("﴿");
        const close = w.lastIndexOf("﴾");
        if (open !== close) inAyah = open > close;
        const word: FlatWord = { i: words.length, text: w, start, end, line, quran };
        words.push(word);
        return word;
      }));
      const last = words.length - 1;
      const item: FlatLine = { i: line, section: si, number: poem && parts.length === 1 ? 0 : ++count, parts: flat, first, last, start: words[first].start, end: words[last].end };
      lines.push(item);
      return item;
    }),
  }));
  // نهاية البيت تشمل صدى آخر كلمة دون أن تلحق بأول البيت التالي
  lines.forEach((l, i) => { l.end = Math.min(l.end + 0.5, lines[i + 1] ? Math.max(l.end, lines[i + 1].start - 0.04) : l.end + 0.5); });
  return { sections, lines, words };
}

/** فهرس آخر كلمة بدأ نطقها عند الزمن t، أو -1 قبل أول كلمة */
export function wordAt(words: FlatWord[], t: number): number {
  let lo = 0;
  let hi = words.length - 1;
  let found = -1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (words[mid].start <= t) { found = mid; lo = mid + 1; } else hi = mid - 1;
  }
  return found;
}

/** نهايات ما يُكشف دفعة واحدة لمن نسي: السطر كله، والفقرة الطويلة جملاً حتى لا ينكشف منها أكثر مما يحتاج */
export function revealEnds(line: FlatLine): number[] {
  const words = line.parts.flat();
  if (words.length <= 20) return [line.last];
  const ends: number[] = [];
  let size = 0;
  for (const w of words) {
    size++;
    const left = line.last - w.i;
    if (left >= 5 && (size >= 14 || (size >= 6 && /[،؛:.؟!]/.test(w.text)))) { ends.push(w.i); size = 0; }
  }
  return [...ends, line.last];
}
