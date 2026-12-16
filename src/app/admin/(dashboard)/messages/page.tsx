import Link from "next/link";
import { MessageActions } from "@/components/admin/MessageActions";
import { formatDate, formatNumber } from "@/lib/arabic";
import { requireAdminPage } from "@/lib/auth";
import { buildHref, decodeSlug, str } from "@/lib/params";
import { SUGGESTION_KINDS, isSuggestionKind, kindInfo } from "@/lib/suggestions";

export const metadata = { title: "الاقتراحات والرسائل" };

type Row = { id: number; kind: string; name: string | null; email: string | null; subject: string | null; message: string; page_url: string | null; is_read: boolean; created_at: string };

const BADGE: Record<string, string> = {
  book: "bg-brand-50 text-brand-800",
  author: "bg-gold-100 text-gold-800",
  improvement: "bg-sky-50 text-sky-800",
  error: "bg-red-50 text-red-700",
  other: "bg-stone-100 text-stone-700",
};

export default async function Messages({ searchParams }: PageProps<"/admin/messages">) {
  const sp = await searchParams;
  const kind = str(sp, "kind");
  const unreadOnly = str(sp, "unread") === "1";
  const { db } = await requireAdminPage();

  let q = db.from("contact_messages").select("*").order("created_at", { ascending: false }).limit(300);
  if (isSuggestionKind(kind)) q = q.eq("kind", kind);
  if (unreadOnly) q = q.eq("is_read", false);
  const [{ data }, { data: unreadRows }] = await Promise.all([
    q,
    db.from("contact_messages").select("kind").eq("is_read", false).limit(5000),
  ]);
  const rows = (data || []) as Row[];
  const unreadBy = new Map<string, number>();
  for (const r of (unreadRows || []) as { kind: string }[]) unreadBy.set(r.kind, (unreadBy.get(r.kind) || 0) + 1);
  const totalUnread = unreadRows?.length || 0;

  const tab = (value: string, label: string, count: number) => {
    const active = (value || "") === (isSuggestionKind(kind) ? kind : "");
    return (
      <Link key={value || "all"} href={buildHref("/admin/messages", { kind: value, unread: unreadOnly ? 1 : undefined })}
        className={`rounded-full border px-4 py-1.5 text-sm font-medium ${active ? "border-brand-800 bg-brand-800 text-white" : "border-gold-200 bg-white hover:border-gold-400"}`}>
        {label}{count > 0 && <span className="mr-2 rounded-full bg-red-500 px-1.5 text-xs text-white">{formatNumber(count)}</span>}
      </Link>
    );
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl font-bold text-brand-900">الاقتراحات والرسائل</h1>
        <p className="mt-1 text-sm text-muted">كل ما يرسله الزوار من صفحة «اقترح علينا» وصفحة «تواصل معنا» يظهر هنا. الرسائل غير المقروءة مميّزة بنقطة حمراء.</p>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {tab("", "الكل", totalUnread)}
        {SUGGESTION_KINDS.map((k) => tab(k.value, k.label, unreadBy.get(k.value) || 0))}
        <Link href={buildHref("/admin/messages", { kind: isSuggestionKind(kind) ? kind : undefined, unread: unreadOnly ? undefined : 1 })}
          className="mr-auto text-sm text-brand-700 hover:underline">
          {unreadOnly ? "عرض الكل" : "غير المقروءة فقط"}
        </Link>
      </div>

      {rows.length === 0 && <p className="rounded-xl bg-white p-8 text-center text-muted">لا توجد رسائل هنا.</p>}
      <div className="space-y-3">
        {rows.map((m) => (
          <article key={m.id} className={`rounded-2xl border bg-white p-5 ${m.is_read ? "border-gold-100" : "border-gold-400 shadow-sm"}`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                {!m.is_read && <span className="inline-block h-2 w-2 rounded-full bg-red-500" />}
                <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${BADGE[m.kind] || BADGE.other}`}>{kindInfo(m.kind).label}</span>
                <span className="font-semibold">{m.name || "زائر"}</span>
                {m.email && <a href={`mailto:${m.email}`} dir="ltr" className="text-sm text-brand-700 hover:underline">{m.email}</a>}
              </div>
              <span className="text-xs text-muted">{formatDate(m.created_at)}</span>
            </div>
            {m.subject && <p className="mt-2 text-sm font-semibold text-gold-700">{m.subject}</p>}
            <p className="mt-2 whitespace-pre-wrap text-sm leading-7">{m.message}</p>
            {m.page_url && (
              <p className="mt-2 text-xs text-muted">أُرسلت من الصفحة: <a href={m.page_url} target="_blank" rel="noreferrer" dir="ltr" className="text-brand-700 hover:underline">{decodeSlug(m.page_url)}</a></p>
            )}
            <div className="mt-3 flex flex-wrap items-center gap-4">
              {m.email && <a href={`mailto:${m.email}?subject=${encodeURIComponent(`رد: ${m.subject || kindInfo(m.kind).label}`)}`} className="text-xs font-semibold text-brand-700 hover:underline">الرد بالبريد</a>}
              <MessageActions id={m.id} read={m.is_read} />
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
