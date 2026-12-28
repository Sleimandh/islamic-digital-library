import { wordKey } from "@/lib/mutun";

/** ok صحيحة، close قريبة (غالباً من خطأ التعرّف على الصوت)، wrong بدّلها، missed أسقطها، rest لم يصل إليها */
export type WordStatus = "ok" | "close" | "wrong" | "missed" | "rest";
export type WordResult = { status: WordStatus; heard?: string };
/** كلمة سمعها المتصفح، ومعها الاحتمالات الأخرى التي اقترحها للعبارة نفسها */
export type HeardWord = { text: string; alternatives?: string[] };
export type Extra = { after: number; text: string };

const NUMBERS: Record<string, string[]> = {
  "1": ["واحد", "احد", "اول", "الاول"],
  "2": ["اثنان", "اثنين", "الثاني", "ثنتان"],
  "3": ["ثلاث", "ثلاثه", "الثلاث", "الثلاثه", "الثالث"],
  "4": ["اربع", "اربعه", "الاربع", "الرابع", "الرابعه"],
  "5": ["خمس", "خمسه", "الخمس", "الخامس"],
  "6": ["ست", "سته", "بسته", "السادس"],
  "7": ["سبع", "سبعه", "السابع"],
  "8": ["ثمان", "ثمانيه", "الثامن"],
  "9": ["تسع", "تسعه", "التاسع"],
  "10": ["عشر", "عشره", "العاشر"],
};
const western = (s: string) => s.replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)));

/** ما لا يفرّق بينه السمع أو تختلف كتابته: الهمزة، والألف اللينة، والتاء المربوطة، وتنوين النصب */
function soundKey(word: string): string {
  return western(word)
    .replace(/[ءئؤ]/g, "")
    .replace(/ه$/, "ت")
    .replace(/(.{2})[اي]$/, "$1")
    .replace(/ا/g, "");
}

/** حروف متقاربة المخرج يخلط بينها السماع الآلي؛ والتصحيح هنا للكلمات لا للمخارج */
const NEAR = new Set(["عا", "حه", "قك", "صس", "ضظ", "ضد", "طت", "ثس", "ثت", "ذز", "ذد", "ظز", "ظذ"].flatMap((p) => [p, p[1] + p[0]]));

function distance(a: string, b: string): number {
  let row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++) {
      const x = a[i - 1];
      const y = b[j - 1];
      next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (x === y ? 0 : NEAR.has(x + y) ? 0.35 : 1));
    }
    row = next;
  }
  return row[b.length];
}

/** تشابه كلمتين مُطبَّعتين بين 0 و1 */
export function similarity(expected: string, heard: string): number {
  if (expected === heard) return 1;
  if (!expected || !heard) return 0;
  const digits = NUMBERS[western(heard)];
  if (digits) return digits.includes(expected) ? 1 : 0;
  // «ال» المشتركة لا تجعل «الغفور» قريبة من «الشكور»
  if (expected.startsWith("ال") && heard.startsWith("ال") && expected.length > 4 && heard.length > 4) return similarity(expected.slice(2), heard.slice(2));
  const [short, long] = expected.length < heard.length ? [expected, heard] : [heard, expected];
  if (short.length / long.length < 0.4) return 0; // أبعد من أن تلتبس، ولا حاجة إلى حساب الفرق
  const plain = 1 - distance(expected, heard) / Math.max(expected.length, heard.length);
  const a = soundKey(expected);
  const b = soundKey(heard);
  if (!a || !b) return plain;
  // «أتى» و«أتا» صوت واحد وإن اختلف الرسم
  if (a === b && plain >= 0.5) return 0.95;
  // «لا» و«ما» و«من» كلمات مختلفة، فلا تتساهل المقارنة في القصيرة
  const sound = a.length > 1 && b.length > 1 ? (1 - distance(a, b) / Math.max(a.length, b.length)) * 0.97 : 0;
  return Math.max(plain, sound);
}

const known = new Map<string, Map<string, number>>();

function rememberedSimilarity(expected: string, heard: string): number {
  let row = known.get(expected);
  if (!row) known.set(expected, (row = new Map()));
  let score = row.get(heard);
  if (score === undefined) row.set(heard, (score = similarity(expected, heard)));
  return score;
}

/** يحفظ تشابه كل زوج من الكلمات المختلفة: المقارنة تُعاد كلما نطق القارئ كلمة، وأغلبها لا يتغير */
function similarityTable(expected: string[], heard: string[]) {
  const number = (keys: string[]) => {
    const ids = new Map<string, number>();
    return { of: keys.map((k) => ids.get(k) ?? (ids.set(k, ids.size), ids.size - 1)), ids };
  };
  const a = number(expected);
  const b = number(heard);
  const width = b.ids.size;
  const table = new Float32Array(a.ids.size * width).fill(-1);
  return (i: number, j: number) => {
    const cell = a.of[i] * width + b.of[j];
    if (table[cell] < 0) table[cell] = rememberedSimilarity(expected[i], heard[j]);
    return table[cell];
  };
}

/** هل «ab» هي «whole» تقريباً؟ يُفحص الطول والطرفان أولاً لأن الأغلب لا يتطابق */
function joinedSimilarity(a: string, b: string, whole: string): number {
  const length = a.length + b.length;
  if (Math.abs(length - whole.length) > 1 || a[0] !== whole[0] || b[b.length - 1] !== whole[whole.length - 1]) return 0;
  return rememberedSimilarity(a + b, whole);
}

const OK = 0.74;
const CLOSE = 0.58;
const CLOSE_SHORT = 0.65; // كلمة من ثلاثة أحرف اختلف منها حرف
const SKIP = 0.62; // كلفة كلمة ساقطة
const EXTRA = 0.5; // كلفة كلمة زائدة

/** تُقرأ «ﷺ» جملة كاملة، ومن تركها في التسميع لم يخطئ في المتن */
const SALAH = ["صلي", "الله", "عليه", "وسلم"];

/**
 * يوازن ما سمعه المتصفح بالمتن كلمة كلمة. من توقف قبل النهاية تبقى كلماته الأخيرة «rest» لا خطأ.
 */
export function compareRecitation(words: string[], heard: HeardWord[]): { words: WordResult[]; extras: Extra[] } {
  type Unit = { key: string; word: number; optional: boolean };
  const units: Unit[] = [];
  words.forEach((w, word) => {
    if (w.includes("ﷺ")) SALAH.forEach((key) => units.push({ key, word, optional: true }));
    const key = wordKey(w);
    if (key) units.push({ key, word, optional: false });
  });
  const said = heard.map((h) => ({ ...h, key: wordKey(h.text) })).filter((h) => h.key);
  const m = said.length;
  // من سُمعت منه m كلمة لا يكون قد بلغ أبعد من هذا، فلا تُقارن بقية المتن
  units.length = Math.min(units.length, m * 2 + 80);
  const n = units.length;
  const results: WordResult[] = words.map(() => ({ status: "rest" }));
  if (!m) return { words: results, extras: [] };

  const alike = similarityTable(units.map((u) => u.key), said.map((h) => h.key));
  const W = m + 1;
  const cost = new Float32Array((n + 1) * W);
  // 1 مقابلة، 2 ساقطة، 3 زائدة، 4 كلمتان من المتن سُمعتا كلمة، 5 كلمة سُمعت كلمتين
  const step = new Uint8Array((n + 1) * W);
  for (let j = 1; j <= m; j++) { cost[j] = j * EXTRA; step[j] = 3; }
  for (let i = 1; i <= n; i++) {
    const skip = units[i - 1].optional ? 0.01 : SKIP;
    cost[i * W] = cost[(i - 1) * W] + skip;
    step[i * W] = 2;
    for (let j = 1; j <= m; j++) {
      const s = alike(i - 1, j - 1);
      // الإبدال البعيد أغلى قليلاً من القريب، وأرخص من إسقاط وزيادة معاً
      let best = cost[(i - 1) * W + j - 1] + (s >= OK ? (1 - s) * 0.4 : 1 - s * 0.6);
      let move = 1;
      const tryMove = (c: number, k: number) => { if (c < best) { best = c; move = k; } };
      tryMove(cost[(i - 1) * W + j] + skip, 2);
      tryMove(cost[i * W + j - 1] + EXTRA, 3);
      if (i > 1 && units[i - 2].word !== units[i - 1].word) {
        const joined = joinedSimilarity(units[i - 2].key, units[i - 1].key, said[j - 1].key);
        if (joined >= 0.8) tryMove(cost[(i - 2) * W + j - 1] + (1 - joined) * 0.4 + 0.02, 4);
      }
      if (j > 1) {
        const joined = joinedSimilarity(said[j - 2].key, said[j - 1].key, units[i - 1].key);
        if (joined >= 0.8) tryMove(cost[(i - 1) * W + j - 2] + (1 - joined) * 0.4 + 0.02, 5);
      }
      cost[i * W + j] = best;
      step[i * W + j] = move;
    }
  }

  // ما بعد آخر كلمة مسموعة ليس خطأ: ابدأ الرجوع من أرخص موضع
  let end = 0;
  for (let i = 1; i <= n; i++) if (cost[i * W + m] <= cost[end * W + m]) end = i;

  const extras: Extra[] = [];
  const matched = (unit: Unit, status: WordStatus, text?: string) => {
    if (!unit.optional) results[unit.word] = status === "ok" ? { status } : { status, heard: text };
    else if (results[unit.word].status === "rest") results[unit.word] = { status: "ok" };
  };
  let i = end;
  let j = m;
  while (i > 0 || j > 0) {
    const move = step[i * W + j];
    if (move === 1) {
      const unit = units[i - 1];
      const word = said[j - 1];
      const s = alike(i - 1, j - 1);
      const other = s < OK && word.alternatives?.some((a) => similarity(unit.key, wordKey(a)) >= 0.85);
      matched(unit, s >= OK || other ? "ok" : s >= (unit.key.length > 3 ? CLOSE : CLOSE_SHORT) ? "close" : "wrong", word.text);
      i--; j--;
    } else if (move === 2) {
      matched(units[i - 1], "missed");
      i--;
    } else if (move === 3) {
      extras.push({ after: i > 0 ? units[i - 1].word : -1, text: said[j - 1].text });
      j--;
    } else if (move === 4) {
      matched(units[i - 1], "ok"); matched(units[i - 2], "ok");
      i -= 2; j--;
    } else {
      matched(units[i - 1], "ok");
      i--; j -= 2;
    }
  }
  return { words: results, extras: extras.reverse() };
}

/** موضع القارئ أثناء التسميع: آخر كلمة وصل إليها */
export function reachedWord(results: WordResult[]): number {
  for (let i = results.length - 1; i >= 0; i--) if (results[i].status === "ok" || results[i].status === "close") return i;
  return -1;
}
