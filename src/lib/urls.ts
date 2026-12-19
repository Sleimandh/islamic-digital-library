export const bookUrl = (slug: string) => `/books/${encodeURIComponent(slug)}`;
export const authorUrl = (slug: string) => `/authors/${encodeURIComponent(slug)}`;
export const categoryUrl = (slug: string) => `/categories/${slug}`;
export const coverUrl = (key: string | null | undefined) => (key ? `/covers/${key}` : null);
const vq = (volume?: number | null) => (volume ? `?v=${volume}` : "");
export const downloadUrl = (id: string, volume?: number | null) => `/api/download/${id}${vq(volume)}`;
export const readUrl = (id: string, volume?: number | null) => `/api/read/${id}${vq(volume)}`;
export const readPageUrl = (slug: string, volume?: number | null) => `${bookUrl(slug)}/read${vq(volume)}`;
