import { categoryIconSlug } from "@/lib/category-tree";

/** لونا المينا (فاتح، داكن) لقرص كل علم من علوم «طلب العلم الشرعي». */
const ENAMEL: Record<string, [string, string]> = {
  "learn-aqeedah": ["#1f7d5b", "#06281c"],
  "learn-fiqh": ["#2c6391", "#0b2138"],
  "learn-usul-al-fiqh": ["#5d7a35", "#1c290c"],
  "learn-hadith": ["#93404a", "#330d14"],
  "learn-mustalah": ["#3c4f94", "#111838"],
  "learn-tafsir": ["#1f7f83", "#062a2d"],
  "learn-ulum-al-quran": ["#6c468c", "#231132"],
  "learn-tajweed": ["#a15a2b", "#381a08"],
  "learn-arabic": ["#2b6c62", "#0a2723"],
  "learn-seerah": ["#2f6ba6", "#0a2140"],
  "learn-tazkiyah": ["#9a3f63", "#350f20"],
};
const DEFAULT_ENAMEL: [string, string] = ["#23845f", "#062419"];

export const learningEnamel = (slug: string) => ENAMEL[slug] ?? DEFAULT_ENAMEL;

const MOTIFS = new Set([
  "learn-sharia", "aqeedah", "fiqh", "usul-al-fiqh", "hadith", "mustalah-al-hadith", "tafsir", "ulum-al-tafsir",
  "tajweed", "arabic-language", "seerah", "tazkiyah",
]);

/** رسم القسم بخلفية شفافة (يُولَّد عبر scripts/build-category-icons.mjs)؛ والقسم الجديد بلا رسم يأخذ رسم طلب العلم. */
export const learningMotifSrc = (slug: string) => {
  const icon = categoryIconSlug(slug);
  return `/icons/learn/${MOTIFS.has(icon) ? icon : "learn-sharia"}.svg`;
};

/** «تعلّم الفقه» ← «الفقه»، حيث يدل السياق على التعلّم. */
export const shortSectionName = (name: string) => name.replace(/^تعلّم\s+/, "");
