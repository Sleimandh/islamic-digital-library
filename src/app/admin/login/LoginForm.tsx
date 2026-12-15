"use client";

import { useActionState } from "react";
import { login, type LoginState } from "./actions";

const input = "w-full rounded-lg border border-gold-200 bg-white px-4 py-3 focus:border-gold-500 focus:outline-none focus:ring-4 focus:ring-gold-400/20";

export function LoginForm() {
  const [state, action, pending] = useActionState<LoginState, FormData>(login, null);
  return (
    <form action={action} className="space-y-4">
      <label className="block"><span className="mb-1 block text-sm text-muted">البريد الإلكتروني</span>
        <input name="email" type="email" required dir="ltr" autoComplete="username" className={`${input} text-left`} /></label>
      <label className="block"><span className="mb-1 block text-sm text-muted">كلمة المرور</span>
        <input name="password" type="password" required dir="ltr" autoComplete="current-password" className={`${input} text-left`} /></label>
      {state?.error && <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{state.error}</p>}
      <button disabled={pending} className="w-full rounded-xl bg-brand-800 py-3 font-semibold text-white hover:bg-brand-700 disabled:opacity-60">
        {pending ? "جارٍ الدخول…" : "تسجيل الدخول"}
      </button>
    </form>
  );
}
