export const bookUrl = (slug: string) => `/books/${encodeURIComponent(slug)}`;
export const authorUrl = (slug: string) => `/authors/${encodeURIComponent(slug)}`;
export const categoryUrl = (slug: string) => `/categories/${slug}`;
export const coverUrl = (key: string | null | undefined) => (key ? `/covers/${key}` : null);
export const downloadUrl = (id: string) => `/api/download/${id}`;
export const readUrl = (id: string) => `/api/read/${id}`;
