const TASHKEEL = /[\u064B-\u065F\u0670\u0640\u06D6-\u06ED]/g;

/** نفس منطق الدالة normalize_ar في قاعدة البيانات. */
export function normalizeArabic(input: string): string {
  return (input || "")
    .replace(TASHKEEL, "")
    .replace(/[أإآٱ]/g, "ا")
    .replace(/ؤ/g, "و")
    .replace(/[ئى]/g, "ي")
    .replace(/ة/g, "ه")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}

/** رابط صديق لمحركات البحث يحافظ على الحروف العربية. */
export function slugify(input: string): string {
  return (input || "")
    .replace(TASHKEEL, "")
    .replace(/[^\p{L}\p{N}\s-]/gu, " ")
    .trim()
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .toLowerCase()
    .slice(0, 80)
    .replace(/^-|-$/g, "");
}

const AR_DIGITS = "٠١٢٣٤٥٦٧٨٩";
export function toArabicDigits(n: number | string): string {
  return String(n).replace(/\d/g, (d) => AR_DIGITS[Number(d)]);
}

export function formatNumber(n: number): string {
  return new Intl.NumberFormat("ar-EG").format(n);
}

export function formatFileSize(bytes?: number | null): string | null {
  if (!bytes) return null;
  const mb = bytes / (1024 * 1024);
  if (mb >= 1) return `${new Intl.NumberFormat("ar-EG", { maximumFractionDigits: 1 }).format(mb)} م.ب`;
  return `${new Intl.NumberFormat("ar-EG", { maximumFractionDigits: 0 }).format(bytes / 1024)} ك.ب`;
}

export function formatDate(iso: string): string {
  return new Intl.DateTimeFormat("ar-EG", { year: "numeric", month: "long", day: "numeric" }).format(new Date(iso));
}

/** الحروف المستخدمة لتصفّح المؤلفين أبجدياً (بعد التطبيع). */
export const ARABIC_LETTERS = [
  "ا", "ب", "ت", "ث", "ج", "ح", "خ", "د", "ذ", "ر", "ز", "س", "ش", "ص",
  "ض", "ط", "ظ", "ع", "غ", "ف", "ق", "ك", "ل", "م", "ن", "ه", "و", "ي",
];

/** «مجلد واحد»، «مجلدان»، «٣ مجلدات»، «١٢ مجلداً». */
export function volumesLabel(n: number): string {
  if (n === 1) return "مجلد واحد";
  if (n === 2) return "مجلدان";
  if (n >= 3 && n <= 10) return `${formatNumber(n)} مجلدات`;
  return `${formatNumber(n)} مجلداً`;
}

/** «درس واحد»، «درسان»، «٣ دروس»، «١٢ درساً»، «١٠٠ درس»؛ وللكتاب المسموع «مقطع واحد»… */
export function lessonsLabel(n: number, audio = false): string {
  const [one, two, few, many] = audio ? ["مقطع", "مقطعان", "مقاطع", "مقطعاً"] : ["درس", "درسان", "دروس", "درساً"];
  if (n === 1) return `${one} واحد`;
  if (n === 2) return two;
  const rest = n % 100;
  if (rest >= 3 && rest <= 10) return `${formatNumber(n)} ${few}`;
  return `${formatNumber(n)} ${rest >= 11 ? many : one}`;
}

/** اسم المجلد للعرض: «المجلد ٣» أو «المجلد ٣: عنوانه». */
export function volumeName(v: { volume_number: number; title: string | null }): string {
  return `المجلد ${formatNumber(v.volume_number)}${v.title ? `: ${v.title}` : ""}`;
}
