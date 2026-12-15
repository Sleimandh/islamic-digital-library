"use client";

import { useTransition } from "react";
import { deleteMessage, setMessageRead } from "@/app/admin/(dashboard)/actions";

export function MessageActions({ id, read }: { id: number; read: boolean }) {
  const [pending, start] = useTransition();
  return (
    <div className={`flex gap-3 text-xs ${pending ? "opacity-50" : ""}`}>
      <button type="button" onClick={() => start(() => setMessageRead(id, !read))} className="text-brand-700 hover:underline">{read ? "تعليم كغير مقروءة" : "تعليم كمقروءة"}</button>
      <button type="button" onClick={() => confirm("حذف الرسالة؟") && start(() => deleteMessage(id))} className="text-red-600 hover:underline">حذف</button>
    </div>
  );
}
