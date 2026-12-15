"use server";

import { redirect } from "next/navigation";
import { createSessionClient } from "@/lib/supabase/server";

export type LoginState = { error: string } | null;

export async function login(_prev: LoginState, form: FormData): Promise<LoginState> {
  const email = String(form.get("email") || "").trim();
  const password = String(form.get("password") || "");
  if (!email || !password) return { error: "أدخل البريد الإلكتروني وكلمة المرور." };

  const db = await createSessionClient();
  const { data, error } = await db.auth.signInWithPassword({ email, password });
  if (error || !data.user) return { error: "بيانات الدخول غير صحيحة." };

  const { data: admin } = await db.from("admins").select("user_id").eq("user_id", data.user.id).maybeSingle();
  if (!admin) {
    await db.auth.signOut();
    return { error: "هذا الحساب لا يملك صلاحية الدخول إلى لوحة التحكم." };
  }
  redirect("/admin");
}

export async function logout() {
  const db = await createSessionClient();
  await db.auth.signOut();
  redirect("/admin/login");
}
