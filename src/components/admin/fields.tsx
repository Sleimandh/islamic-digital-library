import type { ReactNode } from "react";

export const inputCls = "w-full rounded-lg border border-gold-200 bg-white px-3 py-2.5 text-sm focus:border-gold-500 focus:outline-none focus:ring-4 focus:ring-gold-400/20";

export function Field({ label, hint, children, className = "" }: { label: string; hint?: string; children: ReactNode; className?: string }) {
  return (
    <label className={`block ${className}`}>
      <span className="mb-1 block text-sm font-medium text-ink">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-xs text-muted">{hint}</span>}
    </label>
  );
}

export function Progress({ value }: { value: number }) {
  return (
    <div className="h-2 w-full overflow-hidden rounded-full bg-brand-50">
      <div className="h-full bg-brand-600 transition-all" style={{ width: `${value}%` }} />
    </div>
  );
}
