import Link from "next/link";
import type { ReactNode } from "react";
import { Ornament } from "@/components/Ornament";
import { BookIcon, ChevronLeft, ChevronRight } from "@/components/icons";
import { toArabicDigits } from "@/lib/arabic";

export function SectionHeading({ title, subtitle, href, linkLabel = "عرض الكل" }: { title: string; subtitle?: string; href?: string; linkLabel?: string }) {
  return (
    <div data-reveal className="mb-8 flex items-end justify-between gap-4">
      <div>
        <h2 className="font-display text-2xl font-bold text-brand-900 sm:text-3xl">{title}</h2>
        <div className="mt-2 h-0.5 w-16 bg-gradient-to-l from-gold-500 to-transparent" />
        {subtitle && <p className="mt-3 text-sm text-muted">{subtitle}</p>}
      </div>
      {href && (
        <Link href={href} className="flex shrink-0 items-center gap-1 text-sm font-semibold text-brand-700 hover:text-gold-700">
          {linkLabel} <ChevronLeft width={16} height={16} />
        </Link>
      )}
    </div>
  );
}

export function PageHeader({ title, subtitle, children, breadcrumbs, aside }: { title: string; subtitle?: ReactNode; children?: ReactNode; breadcrumbs?: { href: string; label: string }[]; aside?: ReactNode }) {
  const main = (
    <>
      {breadcrumbs && <Breadcrumbs items={breadcrumbs} light />}
      <h1 className="font-display text-3xl font-bold sm:text-4xl">{title}</h1>
      {subtitle && <div className="mt-3 max-w-3xl text-brand-100/85 leading-8">{subtitle}</div>}
    </>
  );
  return (
    <section className="pattern-bg relative overflow-hidden text-white">
      <Ornament className="-left-40 -top-32 h-[26rem] w-[26rem] opacity-15 sm:-left-24 sm:h-[32rem] sm:w-[32rem]" />
      <div className="relative mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16">
        {aside ? (
          <div className="grid items-center gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-12">
            <div>
              {main}
              {children}
            </div>
            <div>{aside}</div>
          </div>
        ) : (
          <>
            {main}
            {children}
          </>
        )}
      </div>
    </section>
  );
}

export function Breadcrumbs({ items, light = false }: { items: { href: string; label: string }[]; light?: boolean }) {
  return (
    <nav aria-label="مسار التنقل" className={`mb-4 text-sm ${light ? "text-gold-200" : "text-muted"}`}>
      <ol className="flex flex-wrap items-center gap-1">
        <li><Link href="/" className="hover:underline">الرئيسية</Link></li>
        {items.map((it) => (
          <li key={it.href} className="flex items-center gap-1">
            <span aria-hidden>‹</span>
            <Link href={it.href} className="hover:underline">{it.label}</Link>
          </li>
        ))}
      </ol>
    </nav>
  );
}

export function EmptyState({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="rounded-2xl border border-dashed border-gold-300 bg-white/60 px-6 py-14 text-center">
      <BookIcon className="mx-auto mb-4 text-gold-500" width={40} height={40} />
      <p className="font-display text-xl font-bold text-brand-900">{title}</p>
      {children && <div className="mt-2 text-sm text-muted">{children}</div>}
    </div>
  );
}

export function Pagination({ page, total, pageSize, makeHref }: { page: number; total: number; pageSize: number; makeHref: (p: number) => string }) {
  const pages = Math.ceil(total / pageSize);
  if (pages <= 1) return null;
  const window: number[] = [];
  for (let p = Math.max(1, page - 2); p <= Math.min(pages, page + 2); p++) window.push(p);
  const cls = "flex h-10 min-w-10 items-center justify-center rounded-lg border px-3 text-sm";
  return (
    <nav className="mt-12 flex flex-wrap items-center justify-center gap-2" aria-label="ترقيم الصفحات">
      {page > 1 && <Link href={makeHref(page - 1)} className={`${cls} border-gold-200 bg-white hover:bg-brand-50`} aria-label="الصفحة السابقة"><ChevronRight width={16} height={16} /></Link>}
      {window[0] > 1 && (<><Link href={makeHref(1)} className={`${cls} border-gold-200 bg-white hover:bg-brand-50`}>{toArabicDigits(1)}</Link>{window[0] > 2 && <span className="px-1 text-muted">…</span>}</>)}
      {window.map((p) => (
        <Link key={p} href={makeHref(p)} aria-current={p === page ? "page" : undefined}
          className={`${cls} ${p === page ? "border-brand-800 bg-brand-800 text-white" : "border-gold-200 bg-white hover:bg-brand-50"}`}>
          {toArabicDigits(p)}
        </Link>
      ))}
      {window[window.length - 1] < pages && (<>{window[window.length - 1] < pages - 1 && <span className="px-1 text-muted">…</span>}<Link href={makeHref(pages)} className={`${cls} border-gold-200 bg-white hover:bg-brand-50`}>{toArabicDigits(pages)}</Link></>)}
      {page < pages && <Link href={makeHref(page + 1)} className={`${cls} border-gold-200 bg-white hover:bg-brand-50`} aria-label="الصفحة التالية"><ChevronLeft width={16} height={16} /></Link>}
    </nav>
  );
}

export function SortTabs({ current, makeHref, options }: { current: string; makeHref: (s: string) => string; options: { value: string; label: string }[] }) {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((o) => (
        <Link key={o.value} href={makeHref(o.value)}
          className={`rounded-full px-4 py-1.5 text-sm transition ${current === o.value ? "bg-brand-800 text-white" : "bg-white text-ink border border-gold-200 hover:bg-brand-50"}`}>
          {o.label}
        </Link>
      ))}
    </div>
  );
}
