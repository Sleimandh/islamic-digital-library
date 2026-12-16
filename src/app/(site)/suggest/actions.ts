"use server";

import { getPublicClient } from "@/lib/supabase/public";
import { isSuggestionKind } from "@/lib/suggestions";

export type SuggestState = { ok: boolean; message: string } | null;

const THANKS = "وصلتنا رسالتك، جزاك الله خيراً. سنطّلع عليها قريباً بإذن الله.";

export async function sendSuggestion(_prev: SuggestState, form: FormData): Promise<SuggestState> {
  // حقل فخ لمكافحة الرسائل الآلية
  if (String(form.get("website") || "")) return { ok: true, message: THANKS };

  const rawKind = String(form.get("kind") || "other");
  const kind = isSuggestionKind(rawKind) ? rawKind : "other";
  const name = String(form.get("name") || "").trim().slice(0, 200);
  const email = String(form.get("email") || "").trim().slice(0, 320);
  const subject = String(form.get("subject") || "").trim().slice(0, 300);
  const message = String(form.get("message") || "").trim().slice(0, 5000);
  const pageUrl = String(form.get("page_url") || "").trim();

  if (!message) return { ok: false, message: "يرجى كتابة نص الاقتراح أو الرسالة." };
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { ok: false, message: "البريد الإلكتروني غير صحيح، صحّحه أو اتركه فارغاً." };

  const db = getPublicClient();
  if (!db) return { ok: false, message: "الخدمة غير متاحة حالياً." };
  const { error } = await db.from("contact_messages").insert({
    kind,
    name: name || null,
    email: email || null,
    subject: subject || null,
    message,
    page_url: pageUrl.startsWith("/") ? pageUrl.slice(0, 500) : null,
  });
  if (error) {
    console.error("suggestion insert", error);
    return { ok: false, message: "تعذّر الإرسال، حاول مرة أخرى لاحقاً." };
  }
  return { ok: true, message: THANKS };
}
