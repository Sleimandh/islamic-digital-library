import { MessageActions } from "@/components/admin/MessageActions";
import { formatDate } from "@/lib/arabic";
import { requireAdminPage } from "@/lib/auth";

export const metadata = { title: "الرسائل" };

export default async function Messages() {
  const { db } = await requireAdminPage();
  const { data } = await db.from("contact_messages").select("*").order("created_at", { ascending: false }).limit(200);
  const rows = (data || []) as { id: number; name: string; email: string; subject: string | null; message: string; is_read: boolean; created_at: string }[];
  return (
    <div className="space-y-6">
      <h1 className="font-display text-3xl font-bold text-brand-900">رسائل التواصل</h1>
      {rows.length === 0 && <p className="rounded-xl bg-white p-8 text-center text-muted">لا توجد رسائل.</p>}
      <div className="space-y-3">
        {rows.map((m) => (
          <article key={m.id} className={`rounded-2xl border bg-white p-5 ${m.is_read ? "border-gold-100" : "border-gold-400 shadow-sm"}`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="font-semibold">{!m.is_read && <span className="ml-2 inline-block h-2 w-2 rounded-full bg-red-500" />}{m.name} <a href={`mailto:${m.email}`} dir="ltr" className="mr-2 text-sm font-normal text-brand-700 hover:underline">{m.email}</a></p>
              <span className="text-xs text-muted">{formatDate(m.created_at)}</span>
            </div>
            {m.subject && <p className="mt-1 text-sm font-semibold text-gold-700">{m.subject}</p>}
            <p className="mt-3 whitespace-pre-wrap text-sm leading-7">{m.message}</p>
            <div className="mt-3"><MessageActions id={m.id} read={m.is_read} /></div>
          </article>
        ))}
      </div>
    </div>
  );
}
