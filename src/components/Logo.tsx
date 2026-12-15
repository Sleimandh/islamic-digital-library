import Link from "next/link";
import { SITE_NAME } from "@/lib/env";

export function LogoMark({ className = "h-11 w-11" }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden>
      <defs>
        <linearGradient id="lg-gold" x1="0" x2="1" y1="0" y2="1">
          <stop offset="0" stopColor="#e2c987" />
          <stop offset="1" stopColor="#a7832f" />
        </linearGradient>
      </defs>
      {/* نجمة ثمانية */}
      <g transform="translate(32 32)">
        <rect x="-22" y="-22" width="44" height="44" rx="4" fill="none" stroke="url(#lg-gold)" strokeWidth="2.5" />
        <rect x="-22" y="-22" width="44" height="44" rx="4" fill="none" stroke="url(#lg-gold)" strokeWidth="2.5" transform="rotate(45)" />
      </g>
      {/* كتاب مفتوح */}
      <path d="M20 26c4-1.6 8-1.6 12 1v14c-4-2.6-8-2.6-12-1Z" fill="url(#lg-gold)" />
      <path d="M44 26c-4-1.6-8-1.6-12 1v14c4-2.6 8-2.6 12-1Z" fill="url(#lg-gold)" opacity=".75" />
    </svg>
  );
}

export function Logo({ light = false }: { light?: boolean }) {
  return (
    <Link href="/" className="flex items-center gap-3 group" aria-label={SITE_NAME}>
      <LogoMark />
      <span className="leading-tight">
        <span className={`block font-display text-xl sm:text-2xl font-bold ${light ? "text-white" : "text-brand-900"}`}>
          المكتبة الإسلامية
        </span>
        <span className={`block text-[11px] tracking-wide ${light ? "text-gold-200" : "text-gold-700"}`}>
          الرقمية · كتب العلوم الشرعية
        </span>
      </span>
    </Link>
  );
}
