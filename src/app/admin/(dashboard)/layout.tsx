import Link from "next/link";
import { AdminNav } from "@/components/admin/AdminNav";
import { LogoutIcon } from "@/components/icons";
import { LogoMark } from "@/components/Logo";
import { requireAdminPage } from "@/lib/auth";
import { logout } from "../login/actions";

export const dynamic = "force-dynamic";

export default async function DashboardLayout({ children }: LayoutProps<"/admin">) {
  const { db, email } = await requireAdminPage();
  const { count } = await db.from("contact_messages").select("id", { count: "exact", head: true }).eq("is_read", false);
  return (
    <div className="lg:flex">
      <aside className="pattern-bg sticky top-0 z-30 flex flex-col gap-4 p-4 lg:h-screen lg:w-64 lg:shrink-0">
        <Link href="/admin" className="flex items-center gap-2 text-white">
          <LogoMark className="h-9 w-9" />
          <span className="font-display text-lg font-bold">لوحة التحكم</span>
        </Link>
        <AdminNav unread={count ?? 0} />
        <div className="mt-auto flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-white/10 pt-3 text-xs text-brand-100/80 lg:block lg:space-y-2 lg:pt-4">
          <Link href="/" target="_blank" className="block hover:text-gold-300">عرض الموقع ↗</Link>
          <p className="truncate" dir="ltr">{email}</p>
          <form action={logout}>
            <button className="flex items-center gap-2 hover:text-gold-300"><LogoutIcon width={16} height={16} /> تسجيل الخروج</button>
          </form>
        </div>
      </aside>
      <div className="min-w-0 flex-1 p-4 sm:p-8">{children}</div>
    </div>
  );
}
