"use client";

import { useEffect, useState } from "react";
import { BookGrid } from "@/components/BookCard";
import { EmptyState } from "@/components/ui";
import { useFavorites } from "@/lib/favorites";
import type { Book } from "@/lib/types";

export function FavoritesList() {
  const { ids } = useFavorites();
  const [result, setResult] = useState<{ key: string; books: Book[] } | null>(null);
  const key = ids.join(",");

  useEffect(() => {
    if (!key) return;
    let cancelled = false;
    fetch(`/api/books?ids=${encodeURIComponent(key)}`)
      .then((r) => (r.ok ? r.json() : { books: [] }))
      .then((d) => !cancelled && setResult({ key, books: d.books || [] }))
      .catch(() => !cancelled && setResult({ key, books: [] }));
    return () => {
      cancelled = true;
    };
  }, [key]);

  const books = !key ? [] : result?.key === key ? result.books : null;

  if (books === null) return <p className="py-10 text-center text-muted">جارٍ التحميل…</p>;
  if (books.length === 0)
    return (
      <EmptyState title="لا توجد كتب في المفضلة بعد">
        اضغط على زر «أضف إلى المفضلة» في صفحة أي كتاب ليُحفظ هنا على جهازك دون الحاجة إلى تسجيل.
      </EmptyState>
    );
  return <BookGrid books={books} />;
}
