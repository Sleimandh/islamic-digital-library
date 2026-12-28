import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/env";
import { matnUrl, MUTUN, MUTUN_PATH } from "@/lib/mutun";
import { getPublicClient } from "@/lib/supabase/public";
import { authorUrl, bookUrl } from "@/lib/urls";

export const revalidate = 3600;

async function fetchAll<T>(table: string, columns: string, filter?: (q: any) => any): Promise<T[]> { // eslint-disable-line @typescript-eslint/no-explicit-any
  const db = getPublicClient();
  if (!db) return [];
  const out: T[] = [];
  for (let from = 0; from < 50000; from += 1000) {
    let q = db.from(table).select(columns).order("created_at").range(from, from + 999);
    if (filter) q = filter(q);
    const { data, error } = await q;
    if (error || !data?.length) break;
    out.push(...(data as T[]));
    if (data.length < 1000) break;
  }
  return out;
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [books, authors, categories] = await Promise.all([
    fetchAll<{ slug: string; updated_at: string }>("books", "slug, updated_at", (q) => q.eq("is_published", true)),
    fetchAll<{ slug: string; updated_at: string }>("authors", "slug, updated_at"),
    fetchAll<{ slug: string }>("categories", "slug"),
  ]);
  const now = new Date();
  return [
    { url: `${SITE_URL}/`, lastModified: now, changeFrequency: "daily", priority: 1 },
    { url: `${SITE_URL}/categories`, lastModified: now, changeFrequency: "weekly", priority: 0.8 },
    { url: `${SITE_URL}${MUTUN_PATH}`, changeFrequency: "monthly", priority: 0.9 },
    ...MUTUN.map((m) => ({ url: `${SITE_URL}${matnUrl(m.slug)}`, changeFrequency: "monthly" as const, priority: 0.8 })),
    { url: `${SITE_URL}/faqieh`, changeFrequency: "monthly", priority: 0.7 },
    { url: `${SITE_URL}/authors`, lastModified: now, changeFrequency: "weekly", priority: 0.8 },
    { url: `${SITE_URL}/books`, lastModified: now, changeFrequency: "daily", priority: 0.7 },
    { url: `${SITE_URL}/about`, changeFrequency: "yearly", priority: 0.3 },
    { url: `${SITE_URL}/contact`, changeFrequency: "yearly", priority: 0.3 },
    { url: `${SITE_URL}/suggest`, changeFrequency: "yearly", priority: 0.4 },
    ...categories.map((c) => ({ url: `${SITE_URL}/categories/${c.slug}`, changeFrequency: "daily" as const, priority: 0.8 })),
    ...books.map((b) => ({ url: `${SITE_URL}${bookUrl(b.slug)}`, lastModified: new Date(b.updated_at), changeFrequency: "monthly" as const, priority: 0.9 })),
    ...authors.map((a) => ({ url: `${SITE_URL}${authorUrl(a.slug)}`, lastModified: new Date(a.updated_at), changeFrequency: "monthly" as const, priority: 0.6 })),
  ];
}
