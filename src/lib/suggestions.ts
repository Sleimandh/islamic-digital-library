export const SUGGESTION_KINDS = [
  { value: "book", label: "اقتراح كتاب", short: "كتاب", hint: "اكتب عنوان الكتاب واسم مؤلفه، وإن أمكن الطبعة أو المحقق.", placeholder: "مثال: كتاب «الموافقات» للشاطبي، بتحقيق مشهور آل سلمان" },
  { value: "author", label: "اقتراح مؤلف", short: "مؤلف", hint: "اكتب اسم العالم أو المؤلف الذي تودّ إضافة كتبه.", placeholder: "مثال: الإمام ابن رجب الحنبلي" },
  { value: "improvement", label: "اقتراح تحسين للموقع", short: "تحسين", hint: "شاركنا فكرتك لتطوير الموقع وتسهيل استخدامه.", placeholder: "مثال: أتمنى إضافة خاصية…" },
  { value: "error", label: "الإبلاغ عن خطأ", short: "خطأ", hint: "صف الخطأ بدقة: في أي كتاب أو صفحة، وما الذي حدث.", placeholder: "مثال: رابط تحميل الكتاب لا يعمل، أو خطأ في اسم المؤلف" },
  { value: "other", label: "رسالة أخرى", short: "أخرى", hint: "اكتب رسالتك وسنطّلع عليها بإذن الله.", placeholder: "" },
] as const;

export type SuggestionKind = (typeof SUGGESTION_KINDS)[number]["value"];

export function isSuggestionKind(v: string): v is SuggestionKind {
  return SUGGESTION_KINDS.some((k) => k.value === v);
}

export function kindInfo(v: string) {
  return SUGGESTION_KINDS.find((k) => k.value === v) ?? SUGGESTION_KINDS[SUGGESTION_KINDS.length - 1];
}
