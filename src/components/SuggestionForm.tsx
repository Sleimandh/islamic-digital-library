"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { sendSuggestion, type SuggestState } from "@/app/(site)/suggest/actions";
import { SUGGESTION_KINDS, type SuggestionKind } from "@/lib/suggestions";

const input = "w-full rounded-lg border border-gold-200 bg-white px-4 py-3 focus:border-gold-500 focus:outline-none focus:ring-4 focus:ring-gold-400/20";

export function SuggestionForm({ defaultKind = "book", defaultSubject = "", pageUrl = "" }: { defaultKind?: SuggestionKind; defaultSubject?: string; pageUrl?: string }) {
  const [state, action, pending] = useActionState<SuggestState, FormData>(sendSuggestion, null);
  const [kind, setKind] = useState<SuggestionKind>(defaultKind);
  const info = SUGGESTION_KINDS.find((k) => k.value === kind)!;

  if (state?.ok) {
    return (
      <div className="space-y-4 rounded-2xl border border-brand-100 bg-brand-50 p-8 text-center">
        <p className="text-lg text-brand-800">{state.message}</p>
        <Link href="/" className="inline-block font-semibold text-brand-700 hover:text-gold-700">العودة إلى الرئيسية ←</Link>
      </div>
    );
  }

  return (
    <form action={action} className="space-y-5">
      <fieldset>
        <legend className="mb-2 text-sm font-semibold text-brand-900">نوع الرسالة</legend>
        <div className="flex flex-wrap gap-2">
          {SUGGESTION_KINDS.map((k) => (
            <label key={k.value} className={`cursor-pointer rounded-full border px-4 py-2 text-sm font-medium transition ${kind === k.value ? "border-brand-800 bg-brand-800 text-white" : "border-gold-200 bg-white text-ink hover:border-gold-400"}`}>
              <input type="radio" name="kind" value={k.value} checked={kind === k.value} onChange={() => setKind(k.value)} className="sr-only" />
              {k.label}
            </label>
          ))}
        </div>
        <p className="mt-2 text-sm text-muted">{info.hint}</p>
      </fieldset>

      <label className="block"><span className="mb-1 block text-sm text-muted">العنوان (اختياري)</span><input name="subject" defaultValue={defaultSubject} maxLength={300} className={input} /></label>
      <label className="block"><span className="mb-1 block text-sm text-muted">التفاصيل *</span><textarea name="message" required rows={6} maxLength={5000} placeholder={info.placeholder} className={input} /></label>

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block"><span className="mb-1 block text-sm text-muted">الاسم (اختياري)</span><input name="name" maxLength={200} className={input} /></label>
        <label className="block"><span className="mb-1 block text-sm text-muted">البريد الإلكتروني (اختياري، إن أردت رداً)</span><input name="email" type="email" dir="ltr" maxLength={320} className={`${input} text-left`} /></label>
      </div>

      <input type="hidden" name="page_url" value={pageUrl} />
      <input name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />
      {state && !state.ok && <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{state.message}</p>}
      <button disabled={pending} className="rounded-xl bg-brand-800 px-8 py-3 font-semibold text-white hover:bg-brand-700 disabled:opacity-60">
        {pending ? "جارٍ الإرسال…" : "إرسال"}
      </button>
    </form>
  );
}
