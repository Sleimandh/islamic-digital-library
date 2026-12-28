import { wordKey } from "@/lib/mutun";

/** ok صحيحة، unsure لم نتيقن منها (الغالب أن السماع الآلي أخطأ)، wrong بدّلها، missed أسقطها، rest لم يصل إليها */
export type WordStatus = "ok" | "unsure" | "wrong" | "missed" | "rest";
export type WordResult = { status: WordStatus; heard?: string };
/** عبارة سمعها المتصفح، ومعها ما ظنّه في أثناء السماع وما اقترحه بدلاً منها */
export type HeardPhrase = { text: string; others?: string[] };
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
const DIFFERENT = 0.52; // دونها كلمة أخرى لا يفسّرها خطأ السماع
const SKIP = 0.62; // كلفة كلمة ساقطة
const EXTRA = 0.5; // كلفة كلمة زائدة

/** تُقرأ «ﷺ» جملة كاملة، ومن تركها في التسميع لم يخطئ في المتن */
const SALAH = ["صلي", "الله", "عليه", "وسلم"];

/** كلمات قصيرة كثيراً ما يبتلعها السماع الآلي بين كلمتين: «و»، «من»، «في»، «أن» */
const LIGHT = 3;

type Unit = { key: string; word: number; optional: boolean };
/** مواضع التقابل: من الوحدات [i, i + units) ومن المسموع [j, j + said) */
type Pair = { i: number; j: number; units: number; said: number; score: number };

/**
 * أرخص مقابلة بين كلمات المتن وما سُمع. «part» تعني أن المسموع جزء من هذا الموضع قد يبدأ من وسطه.
 */
function align(units: Unit[], said: string[], part = false): Pair[] {
  const n = units.length;
  const m = said.length;
  if (!n || !m) return [];
  const alike = similarityTable(units.map((u) => u.key), said);
  const W = m + 1;
  const cost = new Float32Array((n + 1) * W);
  // 1 مقابلة، 2 ساقطة، 3 زائدة، 4 كلمتان من المتن سُمعتا كلمة، 5 كلمة سُمعت كلمتين
  const step = new Uint8Array((n + 1) * W);
  for (let j = 1; j <= m; j++) { cost[j] = j * EXTRA; step[j] = 3; }
  for (let i = 1; i <= n; i++) {
    const skip = units[i - 1].optional ? 0.01 : SKIP;
    cost[i * W] = part ? 0 : cost[(i - 1) * W] + skip;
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
        const joined = joinedSimilarity(units[i - 2].key, units[i - 1].key, said[j - 1]);
        if (joined >= 0.8) tryMove(cost[(i - 2) * W + j - 1] + (1 - joined) * 0.4 + 0.02, 4);
      }
      if (j > 1) {
        const joined = joinedSimilarity(said[j - 2], said[j - 1], units[i - 1].key);
        if (joined >= 0.8) tryMove(cost[(i - 1) * W + j - 2] + (1 - joined) * 0.4 + 0.02, 5);
      }
      cost[i * W + j] = best;
      step[i * W + j] = move;
    }
  }

  // ما بعد آخر كلمة مسموعة ليس خطأ: ابدأ الرجوع من أرخص موضع
  let end = 0;
  for (let i = 1; i <= n; i++) if (cost[i * W + m] <= cost[end * W + m]) end = i;
  const path: Pair[] = [];
  let i = end;
  let j = m;
  while (i > 0 || j > 0) {
    const move = step[i * W + j];
    if (part && j === 0) break;
    const pair = { units: move === 3 ? 0 : move === 4 ? 2 : 1, said: move === 2 ? 0 : move === 5 ? 2 : 1 };
    i -= pair.units;
    j -= pair.said;
    path.push({ i, j, ...pair, score: move === 1 ? alike(i, j) : move > 3 ? 1 : 0 });
  }
  return path.reverse();
}

/**
 * يقابل حروف موضع مختلف كله دفعة واحدة، فالسماع الآلي يقطع الكلمات في غير مواضعها ويصل بعضها ببعض:
 * «مِنَ اقْسَامِ» تُسمع «منا قسام». يعيد نصيب كل كلمة من حروفها التي سُمعت، ومعه ما سُمع مكانها.
 */
function compareLetters(expected: string[], heard: string[]): number[] {
  const sound = (k: string) => soundKey(k.length > 4 && k.startsWith("ال") ? k.slice(2) : k) || k;
  const flat = (keys: string[]) => keys.flatMap((k, w) => [...sound(k)].map((c) => ({ c, w })));
  const a = flat(expected);
  const b = flat(heard);
  const W = b.length + 1;
  const cost = new Float32Array((a.length + 1) * W);
  for (let j = 1; j <= b.length; j++) cost[j] = j;
  const swap = (x: string, y: string) => (x === y ? 0 : NEAR.has(x + y) ? 0.35 : 1.2);
  for (let i = 1; i <= a.length; i++) {
    cost[i * W] = i;
    for (let j = 1; j <= b.length; j++) cost[i * W + j] = Math.min(cost[(i - 1) * W + j] + 1, cost[i * W + j - 1] + 1, cost[(i - 1) * W + j - 1] + swap(a[i - 1].c, b[j - 1].c));
  }
  const kept = expected.map(() => 0);
  const added = expected.map(() => 0);
  let i = a.length;
  let j = b.length;
  while (i > 0 && j > 0) {
    const s = swap(a[i - 1].c, b[j - 1].c);
    if (cost[i * W + j] === Math.fround(cost[(i - 1) * W + j - 1] + s)) { kept[a[i - 1].w] += Math.max(0, 1 - s); i--; j--; }
    else if (cost[i * W + j] === cost[(i - 1) * W + j] + 1) i--;
    else { added[a[i - 1].w]++; j--; }
  }
  const length = expected.map((k) => sound(k).length);
  return expected.map((_, w) => kept[w] / Math.max(length[w], kept[w] + added[w]));
}

const splitWords = (s: string) => s.split(/\s+/).filter((w) => wordKey(w));

/**
 * يوازن ما سمعه المتصفح بالمتن كلمة كلمة. من توقف قبل النهاية تبقى كلماته الأخيرة «rest» لا خطأ.
 *
 * التعرّف الآلي على الصوت يخطئ في السماع، فلا تُعدّ الكلمة خطأ إلا بعد أن تفوتها كل فرصة:
 * ما ظنّه المتصفح أولاً ثم غيّره، وما أعاده القارئ مرة ثانية، وحروف الموضع مجتمعة إن قُطعت كلماته خطأ.
 * وما بقي محتملاً يُحكم عليه بأنه «unsure» لا بأنه خطأ.
 */
export function compareRecitation(words: string[], heard: HeardPhrase[]): { words: WordResult[]; extras: Extra[] } {
  let units: Unit[] = [];
  words.forEach((w, word) => {
    if (w.includes("ﷺ")) SALAH.forEach((key) => units.push({ key, word, optional: true }));
    const key = wordKey(w);
    if (key) units.push({ key, word, optional: false });
  });
  const said = heard.flatMap((h, phrase) => splitWords(h.text).map((text) => ({ text, key: wordKey(text), phrase })));
  const results: WordResult[] = words.map(() => ({ status: "rest" }));
  if (!said.length) return { words: results, extras: [] };
  // من سُمعت منه m كلمة لا يكون قد بلغ أبعد من هذا، فلا تُقارن بقية المتن
  units = units.slice(0, said.length * 2 + 80);

  const path = align(units, said.map((s) => s.key));
  /** أعلى تشابه لكل وحدة؛ ومن بلغت OK فهي صحيحة */
  const best = units.map(() => 0);
  let end = 0;
  for (const p of path) for (let k = 0; k < p.units; k++) { best[p.i + k] = p.score; end = p.i + k + 1; }

  /** يبحث عن كلمات مسموعة بين الوحدات [from, to)، ولا يفيد إلا في تصحيح ما لم يُسمع أولاً */
  const listenAgain = (text: string[], from: number, to: number) => {
    from = Math.max(0, from);
    to = Math.min(end, to);
    if (!text.length || !best.slice(from, to).some((s) => s < OK)) return;
    const found = align(units.slice(from, to), text.map(wordKey), true).filter((p) => p.units && p.score >= OK);
    for (const p of found) {
      // كلمة قصيرة وحدها لا تدل على أنه أعاد الموضع
      const alone = !found.some((q) => q !== p && Math.abs(q.i - p.i) <= 2);
      if (alone && units[from + p.i].key.length <= LIGHT) continue;
      for (let k = 0; k < p.units; k++) best[from + p.i + k] = Math.max(best[from + p.i + k], p.score);
    }
  };

  // 1. ما ظنّه المتصفح في العبارة نفسها قبل أن يستقر على غيره
  const span = heard.map(() => [Infinity, -1]);
  for (const p of path) if (p.units && p.said) { const s = span[said[p.j].phrase]; s[0] = Math.min(s[0], p.i); s[1] = Math.max(s[1], p.i + p.units); }
  heard.forEach((h, k) => { if (span[k][1] >= 0) h.others?.forEach((other) => listenAgain(splitWords(other), span[k][0] - 3, span[k][1] + 3)); });

  // 2. ما أعاده القارئ: كلام زائد يطابق موضعاً قريباً قبله أو بعده
  const extras: Extra[] = [];
  for (let k = 0; k < path.length; k++) {
    if (path[k].units) continue;
    let to = k;
    while (path[to + 1] && !path[to + 1].units) to++;
    const text = path.slice(k, to + 1).map((p) => said[p.j].text);
    const at = path[k].i;
    listenAgain(text, at - text.length - 12, at + text.length + 4);
    const nearby = new Set(units.slice(Math.max(0, at - text.length - 12), at + text.length + 4).map((u) => u.key));
    const word = at > 0 ? units[at - 1].word : -1;
    for (const t of text) if (![...nearby].some((key) => similarity(key, wordKey(t)) >= OK)) extras.push({ after: word, text: t });
    k = to;
  }

  // 3. ما بقي مختلفاً: يُنظر في حروف الموضع كله ثم يُحكم على كل كلمة فيه
  const set = (u: number, status: WordStatus, text?: string) => {
    const { word, optional } = units[u];
    if (!optional) results[word] = status === "ok" || !text ? { status } : { status, heard: text };
    else if (results[word].status === "rest") results[word] = { status: "ok" };
  };
  for (let k = 0; k < path.length; k++) {
    const good = (p: Pair) => p.units > 0 && best.slice(p.i, p.i + p.units).every((s) => s >= OK);
    if (good(path[k])) { for (let u = 0; u < path[k].units; u++) set(path[k].i + u, "ok"); continue; }
    let to = k;
    while (path[to + 1] && !good(path[to + 1])) to++;
    const block = path.slice(k, to + 1);
    const missing = block.filter((p) => p.units);
    if (missing.length) {
      const from = missing[0].i;
      const keys = units.slice(from, missing[missing.length - 1].i + missing[missing.length - 1].units);
      const others = block.filter((p) => p.said);
      const letters = others.length ? compareLetters(keys.map((u) => u.key), others.flatMap((p) => said.slice(p.j, p.j + p.said).map((s) => s.key))) : [];
      const required = keys.filter((u) => !u.optional).length;
      // موضع طويل لم يُفهم منه شيء: الغالب أن الصوت لم يكن واضحاً
      const lost = others.length > 0 && required > 4 && Math.max(...letters) < 0.8;
      for (const p of missing) {
        for (let u = p.i; u < p.i + p.units; u++) {
          const score = Math.max(best[u], letters[u - from] ?? 0);
          const text = p.said ? said.slice(p.j, p.j + p.said).map((s) => s.text).join(" ") : undefined;
          const short = units[u].key.length <= LIGHT;
          // «ث» مكان «ثقة» كلمة لم يكتمل سماعها، لا كلمة أخرى
          const fragment = text !== undefined && wordKey(text).length * 2 < units[u].key.length;
          if (score >= OK) set(u, "ok");
          else if (score >= DIFFERENT || lost || fragment) set(u, "unsure", text);
          else if (p.said) set(u, short && !(required === 1 && wordKey(text!).length <= LIGHT + 1) ? "unsure" : "wrong", text);
          else set(u, short && required === 1 ? "unsure" : "missed");
        }
      }
    }
    k = to;
  }
  return { words: results, extras };
}

/** موضع القارئ أثناء التسميع: آخر كلمة وصل إليها */
export function reachedWord(results: WordResult[]): number {
  for (let i = results.length - 1; i >= 0; i--) if (results[i].status === "ok") return i;
  return -1;
}
