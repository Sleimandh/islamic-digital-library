import "server-only";
import { redirect } from "next/navigation";
import { isSupabaseConfigured } from "@/lib/env";
import { createSessionClient } from "@/lib/supabase/server";

export type AdminSession = {
  db: Awaited<ReturnType<typeof createSessionClient>>;
  userId: string;
  email: string | null;
  role: "admin" | "editor";
};

/** يتحقق من أن المستخدم الحالي مسجّل ومُدرج في جدول admins. */
export async function getAdmin(): Promise<AdminSession | null> {
  if (!isSupabaseConfigured) return null;
  const db = await createSessionClient();
  const { data: { user } } = await db.auth.getUser();
  if (!user) return null;
  const { data: admin } = await db.from("admins").select("role").eq("user_id", user.id).maybeSingle();
  if (!admin) return null;
  return { db, userId: user.id, email: user.email ?? null, role: admin.role as "admin" | "editor" };
}

/** لصفحات لوحة التحكم: يحوّل إلى صفحة الدخول عند عدم الصلاحية. */
export async function requireAdminPage(): Promise<AdminSession> {
  const admin = await getAdmin();
  if (!admin) redirect("/admin/login");
  return admin;
}

/** لإجراءات الخادم ومسارات API: يرمي خطأ عند عدم الصلاحية. */
export async function requireAdmin(): Promise<AdminSession> {
  const admin = await getAdmin();
  if (!admin) throw new Error("غير مصرّح");
  return admin;
}
