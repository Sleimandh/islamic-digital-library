"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { setBookLevel, setBookLevelOrder, type ActionResult } from "@/app/admin/(dashboard)/actions";
import { inputCls } from "@/components/admin/fields";
import { formatNumber, normalizeArabic } from "@/lib/arabic";
import { LEVELS } from "@/lib/learning";
import type { Level } from "@/lib/types";

export type LevelRow = { id: string; title: string; author: string | null; published: boolean; level: Level | null; order: number };

const MAX_OTHERS = 20;

/** كتب القسم مع اختيار مستوى كل كتاب، والبحث عن كتاب من خارج القسم لإضافته. */
export function BookLevels({ sectionId, books, others }: { sectionId: number; books: LevelRow[]; others: LevelRow[] }) {
  const router = useRouter();
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<"all" | "none" | Level>("all");
  const [pending, start] = useTransition();

  const run = (fn: () => Promise<ActionResult>) => start(async () => {
    const r = await fn();
    if (!r.ok) alert(r.error);
    router.refresh();
  });

  const nq = normalizeArabic(q);
  const matches = (b: LevelRow) => !nq || normalizeArabic(`${b.title} ${b.author ?? ""}`).includes(nq);
  const shown = books.filter((b) => matches(b) && (filter === "all" || (filter === "none" ? !b.level : b.level === filter)));
  const outside = nq ? others.filter(matches) : [];
  const count = (f: "none" | Level) => books.filter((b) => (f === "none" ? !b.level : b.level === f)).length;

  const row = (b: LevelRow, inSection: boolean) => (
    <li key={b.id} className="flex flex-wrap items-center gap-x-4 gap-y-3 px-4 py-3">
      <div className="min-w-52 flex-1">
        <p className="font-semibold text-brand-900">{b.title}{!b.published && <span className="mr-2 text-xs font-normal text-muted">(مسودة)</span>}</p>
        {b.author && <p className="text-xs text-muted">{b.author}</p>}
      </div>
      {b.level && (
        <label className="flex items-center gap-2 text-xs text-muted">الترتيب
          <input key={b.order} type="number" defaultValue={b.order} className="w-16 rounded-lg border border-gold-200 px-2 py-1.5 text-sm text-ink"
            onBlur={(e) => { const n = Number(e.target.value); if (n !== b.order) run(() => setBookLevelOrder(sectionId, b.id, n)); }} />
        </label>
      )}
      <div role="group" aria-label={`مستوى ${b.title}`} className="flex gap-1 rounded-xl bg-brand-50 p-1 text-sm">
        {LEVELS.map((l) => (
          <button key={l.level} type="button" disabled={pending} aria-pressed={b.level === l.level} title={l.name}
            onClick={() => run(() => setBookLevel(sectionId, b.id, b.level === l.level ? null : l.level, !inSection))}
            className={`rounded-lg px-3 py-1.5 font-semibold ${b.level === l.level ? "bg-brand-800 text-white" : "text-brand-700 hover:bg-white"}`}>{l.label}</button>
        ))}
      </div>
    </li>
  );

  return (
    <div className="space-y-4" aria-busy={pending}>
      <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="ابحث عن كتاب في هذا القسم أو في المكتبة كلها…" aria-label="بحث عن كتاب" className={inputCls} />
      <div className="flex flex-wrap gap-2 text-sm">
        {([["all", "الكل", books.length], ["none", "بلا مستوى", count("none")], ...LEVELS.map((l) => [l.level, l.label, count(l.level)] as const)] as const).map(([value, label, n]) => (
          <button key={value} type="button" aria-pressed={filter === value} onClick={() => setFilter(value)}
            className={`rounded-full border px-4 py-1.5 font-medium ${filter === value ? "border-brand-800 bg-brand-800 text-white" : "border-gold-200 bg-white hover:border-gold-400"}`}>
            {label} ({formatNumber(n)})
          </button>
        ))}
      </div>
      <ul className={`divide-y divide-gold-100 rounded-xl border border-gold-200 bg-white ${pending ? "opacity-60" : ""}`}>
        {shown.map((b) => row(b, true))}
        {!shown.length && <li className="px-4 py-10 text-center text-sm text-muted">{books.length ? "لا توجد كتب مطابقة في هذا القسم" : "لا توجد كتب في هذا القسم بعد. ابحث أعلاه لإضافة كتاب من المكتبة."}</li>}
      </ul>
      {outside.length > 0 && (
        <div>
          <h2 className="mb-2 font-semibold text-brand-900">من بقية المكتبة <span className="text-sm font-normal text-muted">(اختيار المستوى يضيف الكتاب إلى هذا القسم)</span></h2>
          <ul className="divide-y divide-gold-100 rounded-xl border border-dashed border-gold-400 bg-white">{outside.slice(0, MAX_OTHERS).map((b) => row(b, false))}</ul>
          {outside.length > MAX_OTHERS && <p className="mt-2 text-xs text-muted">تظهر أول {formatNumber(MAX_OTHERS)} نتيجة، أكمل كتابة العنوان لتضييق البحث.</p>}
        </div>
      )}
    </div>
  );
}
