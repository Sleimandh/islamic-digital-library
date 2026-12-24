/** ثوابت قسم «البحث في دروس العلماء» المشتركة بين الخادم والمتصفح. */
export const FAQIEH_URL = "https://faqieh.com";
export const FAQIEH_PATH = "/faqieh";
export const FAQIEH_NAME = "البحث في دروس العلماء";
export const FAQIEH_ICON = "/icons/categories/faqieh.svg";

export type FaqiehTab = { value: string; label: string; type: "transcripts" | "media" | "playlists"; kind?: string };

export const FAQIEH_TABS: FaqiehTab[] = [
  { value: "words", label: "داخل الكلام", type: "transcripts" },
  { value: "lessons", label: "عناوين الدروس", type: "media" },
  { value: "books", label: "كتب مقروءة ومشروحة", type: "playlists", kind: "book_reading" },
  { value: "series", label: "السلاسل العلمية", type: "playlists" },
];
