import type { CSSProperties } from "react";

/** نجمة زخرفية تدور ببطء خلف المحتوى. الحاوية الأم تحتاج relative وoverflow-hidden. */
export function Ornament({ className = "", reverse = false }: { className?: string; reverse?: boolean }) {
  return (
    <span aria-hidden data-ambient className={`pointer-events-none absolute ${className}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/icons/learn/ornament.svg" alt="" className={`h-full w-full ${reverse ? "spin-slow-reverse" : "spin-slow"}`} />
    </span>
  );
}

// مواضع ثابتة (لا عشوائية) حتى يتطابق عرض الخادم والمتصفح: [يمين٪، أعلى٪، قطر، مدة، تأخير]
const DUST = [
  [6, 70, 4, 11, 0], [14, 40, 3, 14, -4], [23, 82, 5, 12, -7], [33, 60, 3, 15, -2], [44, 88, 4, 13, -9],
  [56, 72, 3, 12, -5], [66, 85, 5, 14, -11], [76, 55, 3, 11, -3], [86, 78, 4, 15, -8], [94, 45, 3, 13, -6],
];

/** ذرات ذهبية تطفو بهدوء. */
export function GoldDust() {
  return (
    <span aria-hidden data-ambient className="pointer-events-none absolute inset-0 overflow-hidden">
      {DUST.map(([right, top, size, duration, delay]) => (
        <span
          key={right}
          className="dust"
          style={{ right: `${right}%`, top: `${top}%`, width: size, height: size, animationDuration: `${duration}s`, animationDelay: `${delay}s` } as CSSProperties}
        />
      ))}
    </span>
  );
}
