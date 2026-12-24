import Link from "next/link";

export type Chip = { key: string | number; label: string; href: string; active: boolean };

export function SectionChips({ items, label }: { items: Chip[]; label: string }) {
  return (
    <nav aria-label={label} className="flex flex-wrap gap-2">
      {items.map((c) => (
        <Link key={c.key} href={c.href} aria-current={c.active ? "page" : undefined}
          className={`rounded-full border px-4 py-1.5 text-sm font-medium ${c.active ? "border-brand-800 bg-brand-800 text-white" : "border-gold-200 bg-white hover:border-gold-400"}`}>
          {c.label}
        </Link>
      ))}
    </nav>
  );
}
