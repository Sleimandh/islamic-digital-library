import { redirect } from "next/navigation";
import { LogoMark } from "@/components/Logo";
import { getAdmin } from "@/lib/auth";
import { isSupabaseConfigured } from "@/lib/env";
import { LoginForm } from "./LoginForm";

export const metadata = { title: "تسجيل الدخول" };
export const dynamic = "force-dynamic";

export default async function LoginPage() {
  if (await getAdmin()) redirect("/admin");
  return (
    <div className="pattern-bg flex min-h-screen items-center justify-center px-4">
      <div className="w-full max-w-md rounded-3xl bg-paper p-8 shadow-2xl sm:p-10">
        <div className="mb-8 text-center">
          <LogoMark className="mx-auto h-16 w-16" />
          <h1 className="mt-4 font-display text-2xl font-bold text-brand-900">لوحة تحكم المكتبة</h1>
          <p className="mt-1 text-sm text-muted">الدخول مخصص للمشرفين فقط</p>
        </div>
        {isSupabaseConfigured ? <LoginForm /> : (
          <p className="rounded-lg bg-red-50 p-4 text-sm text-red-700">لم تُضبط متغيرات Supabase بعد. راجع ملف README.</p>
        )}
      </div>
    </div>
  );
}
