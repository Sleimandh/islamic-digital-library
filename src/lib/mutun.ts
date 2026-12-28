import { normalizeArabic } from "@/lib/arabic";

/** قسم «حفظ المتون»: نصوصه وتوقيت كلماته في src/data/mutun، ولا يُحفظ منه شيء في قاعدة البيانات. */
export const MUTUN_PATH = "/mutun";
export const MUTUN_NAME = "حفظ المتون";
export const MUTUN_DESCRIPTION = "استمع إلى المتن وتابع كلماته وهي تُضيء مع صوت القارئ، ثم سمّعه من حفظك ليُظهر لك الموقع مواضع الخطأ.";

export type Matn = {
  slug: string;
  title: string;
  author: string;
  subject: string;
  kind: "poem" | "prose";
  /** عدد الأبيات في المنظومات */
  verses?: number;
  description: string;
  reader: string;
  /** ملف التسجيل على موقع الناشر، وصفحته هناك */
  audio: string;
  page: string;
  /** مدة التسجيل الذي حُسب عليه التوقيت، بالثواني */
  duration: number;
};

const FILES = "https://files.a-alqasim.com/audio/Mutoon";
const PAGES = "https://a-alqasim.com/sounds-explain";

export const MUTUN: Matn[] = [
  {
    slug: "tuhfat-al-atfal",
    title: "تحفة الأطفال",
    author: "سليمان بن حسين الجمزوري",
    subject: "التجويد",
    kind: "poem",
    verses: 61,
    description: "منظومة في أحكام النون الساكنة والتنوين والميم الساكنة واللامات والمدود.",
    reader: "عبد الله الزوري",
    audio: `${FILES}/AbdullahAzZwary/0301ThufatUlAtfaal_AbdullahAzZwary.mp3`,
    page: `${PAGES}/0301thufatulatfaal_abdullahazzwary/`,
    duration: 589.45,
  },
  {
    slug: "bayquniyyah",
    title: "المنظومة البيقونية",
    author: "عمر بن محمد البيقوني",
    subject: "مصطلح الحديث",
    kind: "poem",
    verses: 34,
    description: "منظومة قصيرة تجمع أشهر أنواع الحديث وتعريفاتها.",
    reader: "عبد الله روزي",
    audio: `${FILES}/AbdullahRowzy/0401AlBayqooni_AbdullahRowzy.mp3`,
    page: `${PAGES}/0401albayqooni_abdullahrowzy/`,
    duration: 221.75,
  },
  {
    slug: "qawaid-arba",
    title: "القواعد الأربع",
    author: "محمد بن عبد الوهاب",
    subject: "العقيدة",
    kind: "prose",
    description: "أربع قواعد في معرفة التوحيد والشرك، مع أدلتها من القرآن والسنة.",
    reader: "عبد الله الزوري",
    audio: `${FILES}/AbdullahAzZwary/0202AlQawaidAlArba_AbdullahAzZwary.mp3`,
    page: `${PAGES}/0202alqawaidalarba_abdullahazzwary/`,
    duration: 530.85,
  },
  {
    slug: "usul-thalathah",
    title: "ثلاثة الأصول وأدلتها",
    author: "محمد بن عبد الوهاب",
    subject: "العقيدة",
    kind: "prose",
    description: "معرفة العبد ربه ودينه ونبيه محمداً ﷺ، مع الأدلة.",
    reader: "عبد الله الزوري",
    audio: `${FILES}/AbdullahAzZwary/0201AlUsulAtThalaath_AbdullahAzZwary.mp3`,
    page: `${PAGES}/0201alusulatthalaath_abdullahazzwary/`,
    duration: 1428.56,
  },
];

export const getMatn = (slug: string) => MUTUN.find((m) => m.slug === slug);
export const matnUrl = (slug: string) => `${MUTUN_PATH}/${slug}`;

/** [النص، بداية نطقه، نهايته] والتوقيت بالثواني */
export type TimedWord = [text: string, start: number, end: number];
/** البيت شطران، والفقرة قطعة واحدة */
export type MatnLine = TimedWord[][];
export type MatnText = { sections: { title: string; lines: MatnLine[] }[] };

/** الكلمة بحروفها فقط، بلا تشكيل ولا ترقيم */
export const wordKey = (w: string) => normalizeArabic(w).replace(/[^\u0621-\u064A0-9٠-٩]/g, "");
