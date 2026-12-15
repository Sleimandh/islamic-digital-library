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
