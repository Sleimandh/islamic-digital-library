"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BookIcon, CardsIcon, ChartIcon, LayersIcon, MailIcon, PlayIcon, PlusIcon, QuizIcon, UploadIcon, UserIcon } from "@/components/icons";

const ITEMS = [
  { href: "/admin", label: "الإحصاءات", icon: ChartIcon, exact: true },
  { href: "/admin/books", label: "الكتب", icon: BookIcon, exact: true },
  { href: "/admin/books/new", label: "إضافة كتاب", icon: PlusIcon },
  { href: "/admin/books/bulk", label: "رفع جماعي", icon: UploadIcon },
  { href: "/admin/authors", label: "المؤلفون", icon: UserIcon },
  { href: "/admin/videos", label: "الشروح المرئية", icon: PlayIcon },
  { href: "/admin/levels", label: "مستويات الكتب", icon: LayersIcon },
  { href: "/admin/questions", label: "أسئلة الاختبارات", icon: QuizIcon },
  { href: "/admin/cards", label: "البطاقات التعليمية", icon: CardsIcon },
  { href: "/admin/messages", label: "الاقتراحات والرسائل", icon: MailIcon },
];

export function AdminNav({ unread }: { unread: number }) {
  const path = usePathname();
  return (
    <nav className="flex gap-1 overflow-x-auto lg:flex-col">
      {ITEMS.map(({ href, label, icon: Icon, exact }) => {
        const active = exact ? path === href : path.startsWith(href);
        return (
          <Link key={href} href={href}
            className={`flex shrink-0 items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition ${active ? "bg-gold-500 text-brand-950" : "text-brand-100 hover:bg-white/10"}`}>
            <Icon width={18} height={18} /> {label}
            {href === "/admin/messages" && unread > 0 && (
              <span className="mr-auto rounded-full bg-red-500 px-2 text-xs text-white">{unread}</span>
            )}
          </Link>
        );
      })}
    </nav>
  );
}
