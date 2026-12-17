/** صور الغلاف الرئيسية لبعض الأقسام (تُعرض أعلى صفحة القسم). */
export type CategoryBanner = {
  /** العنوان الظاهر فوق الصورة (أو النص البديل إن كان العنوان مرسوماً داخل الصورة) */
  title: string;
  /** الصورة الكاملة للكمبيوتر */
  src: string;
  /** نسخة أخف للهواتف */
  srcSmall: string;
  /**
   * إن كانت الصورة لافتة جاهزة تحمل عنوانها بنفسها: تُعرض كاملة بنسبتها الأصلية
   * دون قص ودون نص إضافي فوقها. القيمة هي أبعاد الصورة الأصلية.
   */
  intrinsic?: { width: number; height: number };
};

export const CATEGORY_BANNERS: Record<string, CategoryBanner> = {
  "refuting-ahbash": {
    title: "الرد على فرقة الأحباش",
    src: "/banners/refuting-ahbash.webp",
    srcSmall: "/banners/refuting-ahbash-sm.webp",
  },
  "refuting-druze": {
    title: "فرقة الدروز",
    src: "/banners/refuting-druze.webp",
    srcSmall: "/banners/refuting-druze-sm.webp",
    intrinsic: { width: 2172, height: 724 },
  },
  "refuting-rafidah": {
    title: "الرد على الشيعة",
    src: "/banners/refuting-rafidah.webp",
    srcSmall: "/banners/refuting-rafidah-sm.webp",
    intrinsic: { width: 2172, height: 724 },
  },
  "refuting-nusayris": {
    title: "الرد على النصيرية",
    src: "/banners/refuting-nusayris.webp",
    srcSmall: "/banners/refuting-nusayris-sm.webp",
    intrinsic: { width: 2172, height: 724 },
  },
  "refuting-takfiris": {
    title: "الرد على الخوارج",
    src: "/banners/refuting-takfiris.webp",
    srcSmall: "/banners/refuting-takfiris-sm.webp",
    intrinsic: { width: 2172, height: 724 },
  },
  "refuting-tablighi": {
    title: "الرد على جماعة التبليغ",
    src: "/banners/refuting-tablighi.webp",
    srcSmall: "/banners/refuting-tablighi-sm.webp",
    intrinsic: { width: 2172, height: 724 },
  },
  "refuting-ashairah": {
    title: "الرد على الأشاعرة والماتريدية",
    src: "/banners/refuting-ashairah.webp",
    srcSmall: "/banners/refuting-ashairah-sm.webp",
    intrinsic: { width: 1774, height: 887 },
  },
  "refuting-sufis": {
    title: "الرد على الصوفية",
    src: "/banners/refuting-sufis-v2.webp",
    srcSmall: "/banners/refuting-sufis-v2-sm.webp",
    intrinsic: { width: 2172, height: 724 },
  },
  "refuting-muslim-brotherhood": {
    title: "الرد على الإخوان المسلمين",
    src: "/banners/refuting-muslim-brotherhood.webp",
    srcSmall: "/banners/refuting-muslim-brotherhood-sm.webp",
    intrinsic: { width: 2172, height: 724 },
  },
};
