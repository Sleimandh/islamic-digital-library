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
  {
    slug: "nawaqid-al-islam",
    title: "نواقض الإسلام",
    author: "محمد بن عبد الوهاب",
    subject: "العقيدة",
    kind: "prose",
    description: "عشرة نواقض من أعظم ما يفسد الإسلام، مع أدلتها.",
    reader: "عبد الله الزوري",
    audio: `${FILES}/AbdullahAzZwary/0203NawaaqidAlIslaam_AbdullahAzZwary.mp3`,
    page: `${PAGES}/0203nawaaqidalislaam_abdullahazzwary/`,
    duration: 252.12,
  },
  {
    slug: "al-aqidah-at-tahawiyyah",
    title: "العقيدة الطحاوية",
    author: "أبو جعفر أحمد بن محمد الطحاوي",
    subject: "العقيدة",
    kind: "prose",
    description: "بيان اعتقاد أهل السنة والجماعة في التوحيد والنبوة والقرآن والقدر واليوم الآخر والصحابة.",
    reader: "عبد الله الزوري",
    audio: `${FILES}/AbdullahAzZwary/0504AlAqidahAtTahawiyah_AbdullahAzZwary.mp3`,
    page: `${PAGES}/0504alaqidahattahawiyah_abdullahazzwary/`,
    duration: 1397.05,
  },
  {
    slug: "al-arbaun-an-nawawiyyah",
    title: "الأربعون النووية",
    author: "يحيى بن شرف النووي، وزيادات ابن رجب",
    subject: "الحديث",
    kind: "prose",
    description: "الأحاديث الجامعة التي جمعها النووي، ومعها زيادة ابن رجب إلى تمام خمسين حديثاً.",
    reader: "عبد الله الزوري",
    audio: `${FILES}/AbdullahAzZwary/0204AlArbaunAnNawawiyah_AbdullahAzZwary.mp3`,
    page: `${PAGES}/0204alarbaunannawawiyah_abdullahazzwary/`,
    duration: 2419.07,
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
    slug: "shurut-as-salah",
    title: "شروط الصلاة وأركانها وواجباتها",
    author: "محمد بن عبد الوهاب",
    subject: "الفقه",
    kind: "prose",
    description: "شروط الصلاة وأركانها وواجباتها، وفروض الوضوء ونواقضه، مع أدلتها.",
    reader: "عبد الله الزوري",
    audio: `${FILES}/AbdullahAzZwary/0302ShurutAsSalaah_AbdullahAzZwary.mp3`,
    page: `${PAGES}/0302shurutassalaah_abdullahazzwary/`,
    duration: 1001.93,
  },
  {
    slug: "al-waraqat",
    title: "الورقات",
    author: "أبو المعالي عبد الملك الجويني",
    subject: "أصول الفقه",
    kind: "prose",
    description: "مختصر في أصول الفقه: أقسام الكلام، والأمر والنهي، والعام والخاص، والنسخ والإجماع والقياس.",
    reader: "عبد الله الزوري",
    audio: `${FILES}/AbdullahAzZwary/0501AlWaraqat_AbdullahAzZwary.mp3`,
    page: `${PAGES}/0501alwaraqat_abdullahazzwary/`,
    duration: 1088.0,
  },
  {
    slug: "ar-rahbiyyah",
    title: "الرحبية",
    author: "أبو عبد الله محمد الرحبي",
    subject: "الفرائض",
    kind: "poem",
    verses: 187,
    description: "منظومة في علم المواريث، ومعها أحد عشر بيتاً في الرد وذوي الأرحام نظمها عبد الله بن صالح الخليفي.",
    reader: "عبد الله الزوري",
    audio: `${FILES}/AbdullahAzZwary/0503ArRahbiyah_AbdullahAzZwary.mp3`,
    page: `${PAGES}/0503arrahbiyah_abdullahazzwary/`,
    duration: 1587.83,
  },
  {
    slug: "al-ajurrumiyyah",
    title: "المقدمة الآجرومية",
    author: "محمد بن محمد ابن آجروم الصنهاجي",
    subject: "النحو",
    kind: "prose",
    description: "مقدمة المبتدئ في النحو: الكلام والإعراب، والمرفوعات والمنصوبات والمخفوضات.",
    reader: "عبد الله الزوري",
    audio: `${FILES}/AbdullahAzZwary/0403AlAajurrumiyyah_AbdullahAzZwary.mp3`,
    page: `${PAGES}/0403alaajurrumiyyah_abdullahazzwary/`,
    duration: 1254.3,
  },
  {
    slug: "qasidat-al-ilbiri",
    title: "قصيدة الإلبيري",
    author: "أبو إسحاق إبراهيم بن مسعود الإلبيري",
    subject: "الآداب",
    kind: "poem",
    verses: 113,
    description: "قصيدة في الحث على طلب العلم والعمل به والزهد في الدنيا.",
    reader: "عبد الله روزي",
    audio: `${FILES}/AbdullahRowzy/0402AlIlbiri_AbdullahRowzy.mp3`,
    page: `${PAGES}/0402alilbiri_abdullahrowzy/`,
    duration: 678.66,
  },
  {
    slug: "unwan-al-hikam",
    title: "عنوان الحكم",
    author: "أبو الفتح علي بن محمد البستي",
    subject: "الآداب",
    kind: "poem",
    verses: 59,
    description: "قصيدة في الحكم ومكارم الأخلاق.",
    reader: "عبد الله الزوري",
    audio: `${FILES}/AbdullahAzZwary/0502UnwanAlHikm_AbdullahAzZwary.mp3`,
    page: `${PAGES}/0502unwanalhikm_abdullahazzwary/`,
    duration: 637.02,
  },
];

/** المتون التي تظهر في لوحة الصفحة الرئيسية، وبقيتها في صفحة القسم */
export const FEATURED_MUTUN = ["tuhfat-al-atfal", "al-arbaun-an-nawawiyyah", "usul-thalathah", "al-ajurrumiyyah"].map((slug) => MUTUN.find((m) => m.slug === slug)!);

export const getMatn = (slug: string) => MUTUN.find((m) => m.slug === slug);
export const matnUrl = (slug: string) => `${MUTUN_PATH}/${slug}`;

/** [النص، بداية نطقه، نهايته] والتوقيت بالثواني */
export type TimedWord = [text: string, start: number, end: number];
/** البيت شطران، والفقرة قطعة واحدة */
export type MatnLine = TimedWord[][];
export type MatnText = { sections: { title: string; lines: MatnLine[] }[] };

/** الكلمة بحروفها فقط، بلا تشكيل ولا ترقيم */
export const wordKey = (w: string) => normalizeArabic(w).replace(/[^\u0621-\u064A0-9٠-٩]/g, "");
