"use server";

import { getPublicClient } from "@/lib/supabase/public";

export type ContactState = { ok: boolean; message: string } | null;

export async function sendContact(_prev: ContactState, form: FormData): Promise<ContactState> {
  // حقل فخ لمكافحة الرسائل الآلية
  if (String(form.get("website") || "")) return { ok: true, message: "تم إرسال رسالتك بنجاح، جزاك الله خيراً." };

  const name = String(form.get("name") || "").trim().slice(0, 200);
  const email = String(form.get("email") || "").trim().slice(0, 320);
  const subject = String(form.get("subject") || "").trim().slice(0, 300);
  const message = String(form.get("message") || "").trim().slice(0, 5000);

  if (!name || !message) return { ok: false, message: "يرجى كتابة الاسم ونص الرسالة." };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { ok: false, message: "يرجى إدخال بريد إلكتروني صحيح." };

  const db = getPublicClient();
  if (!db) return { ok: false, message: "الخدمة غير متاحة حالياً." };
  const { error } = await db.from("contact_messages").insert({ name, email, subject: subject || null, message });
  if (error) {
    console.error("contact insert", error);
    return { ok: false, message: "تعذّر إرسال الرسالة، حاول مرة أخرى لاحقاً." };
  }
  return { ok: true, message: "تم إرسال رسالتك بنجاح، جزاك الله خيراً. سنرد عليك قريباً بإذن الله." };
}
