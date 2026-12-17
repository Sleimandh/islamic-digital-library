/** صور الغلاف الرئيسية لبعض الأقسام (تُعرض أعلى صفحة القسم). */
export type CategoryBanner = {
  /** العنوان الظاهر فوق الصورة */
  title: string;
  /** الصورة الكاملة للكمبيوتر */
  src: string;
  /** نسخة أخف للهواتف */
  srcSmall: string;
};

export const CATEGORY_BANNERS: Record<string, CategoryBanner> = {
  "refuting-ahbash": {
    title: "الرد على فرقة الأحباش",
    src: "/banners/refuting-ahbash.webp",
    srcSmall: "/banners/refuting-ahbash-sm.webp",
  },
};
