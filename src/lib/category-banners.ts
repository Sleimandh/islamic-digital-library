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
  /**
   * أبعاد نسخة الهاتف إن كانت بنسبة مختلفة عن نسخة الكمبيوتر
   * (مثلاً لافتة عريضة 3:1 للكمبيوتر، ونسخة 2:1 للهاتف حتى يبقى العنوان مقروءاً).
   */
  smallIntrinsic?: { width: number; height: number };
  /**
   * أقصى ارتفاع (بالبكسل) على الشاشات المتوسطة فما فوق، للافتات الأطول من المعتاد.
   * تُعرض الصورة كاملة في الوسط وتُملأ الجوانب بنسخة مموّهة منها.
   */
  desktopMaxHeight?: number;
};

export const CATEGORY_BANNERS: Record<string, CategoryBanner> = {
  "seerah": {
    title: "السيرة النبوية",
    src: "/banners/seerah-v2.webp",
    srcSmall: "/banners/seerah-v2-sm.webp",
    intrinsic: { width: 1774, height: 591 },
    smallIntrinsic: { width: 1200, height: 600 },
  },
  "aqeedah": {
    title: "العقيدة",
    src: "/banners/aqeedah-v2.webp",
    srcSmall: "/banners/aqeedah-v2-sm.webp",
    intrinsic: { width: 1774, height: 591 },
    smallIntrinsic: { width: 1200, height: 600 },
  },
  "tazkiyah": {
    title: "تزكية النفس",
    src: "/banners/tazkiyah-v2.webp",
    srcSmall: "/banners/tazkiyah-v2-sm.webp",
    intrinsic: { width: 1774, height: 591 },
    smallIntrinsic: { width: 1200, height: 600 },
  },
  "ulum-al-tafsir": {
    title: "علوم التفسير",
    src: "/banners/ulum-al-tafsir-v2.webp",
    srcSmall: "/banners/ulum-al-tafsir-v2-sm.webp",
    intrinsic: { width: 1774, height: 591 },
    smallIntrinsic: { width: 1200, height: 600 },
  },
  "history": {
    title: "التاريخ",
    src: "/banners/history-v2.webp",
    srcSmall: "/banners/history-v2-sm.webp",
    intrinsic: { width: 1774, height: 591 },
    smallIntrinsic: { width: 1200, height: 600 },
  },
  "tafsir": {
    title: "تفاسير القرآن",
    src: "/banners/tafsir-v2.webp",
    srcSmall: "/banners/tafsir-v2-sm.webp",
    intrinsic: { width: 1774, height: 591 },
    smallIntrinsic: { width: 1200, height: 600 },
  },
  "islamic-medicine": {
    title: "الطب الإسلامي",
    src: "/banners/islamic-medicine-v2.webp",
    srcSmall: "/banners/islamic-medicine-v2-sm.webp",
    intrinsic: { width: 1774, height: 591 },
    smallIntrinsic: { width: 1200, height: 600 },
  },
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
  "refuting-christians": {
    title: "الرد على النصارى",
    src: "/banners/refuting-christians.webp",
    srcSmall: "/banners/refuting-christians-sm.webp",
    intrinsic: { width: 2172, height: 724 },
  },
  "refuting-atheists": {
    title: "الرد على الملحدين",
    src: "/banners/refuting-atheists.webp",
    srcSmall: "/banners/refuting-atheists-sm.webp",
    intrinsic: { width: 2172, height: 724 },
  },
  "refuting-hindus-buddhists": {
    title: "الرد على الهندوس والبوذية",
    src: "/banners/refuting-hindus-buddhists.webp",
    srcSmall: "/banners/refuting-hindus-buddhists-sm.webp",
    intrinsic: { width: 1672, height: 941 },
    desktopMaxHeight: 520,
  },
  "refuting-sorcery": {
    title: "الرد على السحرة والمشعوذين",
    src: "/banners/refuting-sorcery.webp",
    srcSmall: "/banners/refuting-sorcery-sm.webp",
    intrinsic: { width: 2172, height: 724 },
  },
  "refuting-sects": {
    title: "الرد على الفرق الإسلامية",
    src: "/banners/refuting-sects.webp",
    srcSmall: "/banners/refuting-sects-sm.webp",
    intrinsic: { width: 1671, height: 941 },
    desktopMaxHeight: 520,
  },
};
