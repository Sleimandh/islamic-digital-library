import type { CSSProperties } from "react";
import type { CategoryBanner } from "@/lib/category-banners";

/** غلاف بصري بعرض الصفحة كاملاً، يوضع مباشرة أسفل شريط التنقل. */
export function CategoryHero({ banner }: { banner: CategoryBanner }) {
  // لافتة جاهزة بعنوانها: تُعرض كاملة بنسبتها الأصلية، بلا قص ولا نص مكرر.
  if (banner.intrinsic) {
    const { width, height } = banner.intrinsic;

    // لافتة أطول من المعتاد: كاملة على الهاتف، ومحدودة الارتفاع على الشاشات الأكبر
    // مع خلفية مموّهة من الصورة نفسها تملأ الجانبين.
    if (banner.desktopMaxHeight) {
      const style = {
        "--hero-lg": `url(${banner.src})`,
        "--hero-max-h": `${banner.desktopMaxHeight}px`,
      } as CSSProperties;
      return (
        <section style={style} className="relative isolate w-full overflow-hidden bg-brand-950">
          <div
            aria-hidden
            className="absolute inset-0 -z-10 hidden scale-110 bg-(image:--hero-lg) bg-cover bg-center opacity-60 blur-2xl md:block"
          />
          <div aria-hidden className="absolute inset-0 -z-10 hidden bg-black/30 md:block" />
          <picture>
            <source media="(min-width: 768px)" srcSet={banner.src} />
            <img
              src={banner.srcSmall}
              alt={banner.title}
              width={width}
              height={height}
              fetchPriority="high"
              className="mx-auto block h-auto w-full md:max-h-(--hero-max-h) md:w-auto md:shadow-[0_0_40px_rgba(0,0,0,0.6)]"
            />
          </picture>
        </section>
      );
    }

    // تملأ عرض الصفحة من الحافة إلى الحافة على كل المقاسات، بلا فراغات جانبية.
    const small = banner.smallIntrinsic ?? { width, height };
    return (
      <section className="w-full bg-brand-950">
        <picture>
          <source media="(min-width: 768px)" srcSet={banner.src} width={width} height={height} />
          <img
            src={banner.srcSmall}
            alt={banner.title}
            width={small.width}
            height={small.height}
            fetchPriority="high"
            className="block h-auto w-full"
          />
        </picture>
      </section>
    );
  }

  const style = {
    "--hero-sm": `url(${banner.srcSmall})`,
    "--hero-lg": `url(${banner.src})`,
  } as CSSProperties;

  return (
    <section
      role="img"
      aria-label={banner.title}
      style={style}
      className="relative isolate flex w-full items-center justify-center overflow-hidden bg-brand-950 bg-(image:--hero-sm) bg-cover bg-no-repeat bg-position-[center_20%] aspect-4/3 sm:aspect-16/9 md:bg-(image:--hero-lg) md:aspect-[2.2/1] md:bg-position-[center_28%] lg:aspect-3/1 lg:bg-position-[center_32%] 2xl:max-h-[640px]"
    >
      {/* تظليل لتحسين وضوح النص مع إبقاء الوجوه ظاهرة */}
      <div aria-hidden className="absolute inset-0 -z-10 bg-black/40" />
      <div aria-hidden className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_center,rgba(0,0,0,0.55)_0%,rgba(0,0,0,0.15)_55%,transparent_80%)]" />
      <div aria-hidden className="absolute inset-x-0 bottom-0 -z-10 h-1/4 bg-linear-to-t from-brand-950/80 to-transparent" />

      <div className="px-4 text-center">
        <div aria-hidden className="ornament-divider mx-auto mb-3 w-40 text-sm sm:w-56 sm:mb-4">۞</div>
        <p className="font-display text-3xl font-bold leading-tight text-white drop-shadow-[0_3px_12px_rgba(0,0,0,0.85)] sm:text-5xl lg:text-6xl">
          {banner.title}
        </p>
        <div aria-hidden className="mx-auto mt-4 h-0.5 w-24 rounded-full bg-gold-400 sm:mt-5 sm:w-32" />
      </div>
    </section>
  );
}
