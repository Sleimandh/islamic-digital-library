"use client";

import { useState } from "react";
import { HeartIcon, ShareIcon } from "@/components/icons";
import { useFavorites } from "@/lib/favorites";

export function FavoriteButton({ bookId }: { bookId: string }) {
  const { has, toggle } = useFavorites();
  const active = has(bookId);
  return (
    <button
      type="button"
      onClick={() => toggle(bookId)}
      aria-pressed={active}
      className={`flex items-center justify-center gap-2 rounded-xl border px-4 py-3 text-sm font-semibold transition ${active ? "border-red-200 bg-red-50 text-red-700" : "border-gold-300 bg-white text-brand-800 hover:bg-brand-50"}`}
    >
      <HeartIcon filled={active} width={18} height={18} />
      {active ? "في المفضلة" : "المفضلة"}
    </button>
  );
}

export function ShareButton({ title, url }: { title: string; url: string }) {
  const [copied, setCopied] = useState(false);
  const [open, setOpen] = useState(false);

  async function share() {
    if (typeof navigator !== "undefined" && navigator.share) {
      try {
        await navigator.share({ title, url });
        return;
      } catch {
        /* أُلغيت المشاركة */
      }
    }
    setOpen((v) => !v);
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* تجاهل */
    }
  }

  const enc = encodeURIComponent;
  const links = [
    { label: "واتساب", href: `https://wa.me/?text=${enc(`${title}\n${url}`)}` },
    { label: "تيليجرام", href: `https://t.me/share/url?url=${enc(url)}&text=${enc(title)}` },
    { label: "إكس", href: `https://x.com/intent/post?url=${enc(url)}&text=${enc(title)}` },
    { label: "فيسبوك", href: `https://www.facebook.com/sharer/sharer.php?u=${enc(url)}` },
  ];

  return (
    <div className="relative">
      <button type="button" onClick={share} className="flex w-full items-center justify-center gap-2 rounded-xl border border-gold-300 bg-white px-4 py-3 text-sm font-semibold text-brand-800 hover:bg-brand-50">
        <ShareIcon width={18} height={18} /> مشاركة
      </button>
      {open && (
        <div className="absolute left-0 right-0 top-full z-20 mt-2 rounded-xl border border-gold-200 bg-white p-2 shadow-xl">
          {links.map((l) => (
            <a key={l.label} href={l.href} target="_blank" rel="noopener noreferrer" className="block rounded-md px-3 py-2 text-sm hover:bg-brand-50">
              {l.label}
            </a>
          ))}
          <button type="button" onClick={copy} className="block w-full rounded-md px-3 py-2 text-right text-sm hover:bg-brand-50">
            {copied ? "✓ تم نسخ الرابط" : "نسخ الرابط"}
          </button>
        </div>
      )}
    </div>
  );
}
