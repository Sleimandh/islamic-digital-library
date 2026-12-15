"use client";

import { useActionState } from "react";
import { sendContact, type ContactState } from "./actions";

const input = "w-full rounded-lg border border-gold-200 bg-white px-4 py-3 focus:border-gold-500 focus:outline-none focus:ring-4 focus:ring-gold-400/20";

export function ContactForm() {
  const [state, action, pending] = useActionState<ContactState, FormData>(sendContact, null);
  if (state?.ok) {
    return <div className="rounded-2xl border border-brand-100 bg-brand-50 p-8 text-center text-lg text-brand-800">{state.message}</div>;
  }
  return (
    <form action={action} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block"><span className="mb-1 block text-sm text-muted">الاسم *</span><input name="name" required maxLength={200} className={input} /></label>
        <label className="block"><span className="mb-1 block text-sm text-muted">البريد الإلكتروني *</span><input name="email" type="email" required dir="ltr" maxLength={320} className={`${input} text-left`} /></label>
      </div>
      <label className="block"><span className="mb-1 block text-sm text-muted">الموضوع</span><input name="subject" maxLength={300} className={input} /></label>
      <label className="block"><span className="mb-1 block text-sm text-muted">الرسالة *</span><textarea name="message" required rows={6} maxLength={5000} className={input} /></label>
      <input name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />
      {state && !state.ok && <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{state.message}</p>}
      <button disabled={pending} className="rounded-xl bg-brand-800 px-8 py-3 font-semibold text-white hover:bg-brand-700 disabled:opacity-60">
        {pending ? "جارٍ الإرسال…" : "إرسال الرسالة"}
      </button>
    </form>
  );
}
