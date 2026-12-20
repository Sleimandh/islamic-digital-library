/** آيات أو اقتباسات اختيارية تُعرض في رأس صفحة بعض الأقسام. */
export type CategoryQuote = {
  /** نص الآية أو الاقتباس بالتشكيل (دون الأقواس المزخرفة، تضاف تلقائياً للآيات) */
  text: string;
  /** المصدر، مثل «سورة طه: 66» */
  source: string;
  /** آية قرآنية: تُحاط بالأقواس القرآنية ﴿ ﴾ */
  quran?: boolean;
};

export const CATEGORY_QUOTES: Record<string, CategoryQuote> = {
  "refuting-sorcery": {
    text: "قالَ بَل أَلقوا فَإِذا حِبالُهُم وَعِصِيُّهُم يُخَيَّلُ إِلَيهِ مِن سِحرِهِم أَنَّها تَسعى",
    source: "سورة طه: 66",
    quran: true,
  },
};
