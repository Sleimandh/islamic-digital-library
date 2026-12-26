import "server-only";
import { LEARNING_SLUG } from "@/lib/category-tree";
import { getPublicClient } from "@/lib/supabase/public";
import type { Author, Book, BookSort, Category, LearningCard, Level, QuizQuestion, Video } from "@/lib/types";

export const PAGE_SIZE = 24;

export const BOOK_SELECT =
  "id, slug, title, subtitle, author_id, description, pages, language, publisher, edition, file_key, file_size, file_name, cover_key, is_featured, is_published, download_count, volume_count, created_at, updated_at, author:authors(id, slug, name), book_categories(category:categories(id, slug, name))";

/** صفحة الكتاب: مع المجلدات. */
export const BOOK_DETAIL_SELECT = `${BOOK_SELECT}, book_volumes(id, volume_number, title, file_key, file_size, file_name, pages)`;

export const VIDEO_SELECT =
  "id, kind, title, scholar, youtube_id, playlist_id, playlist_items, category_id, book_id, level, sort_order, is_published, book:books(id, slug, title)";

type RawBook = Omit<Book, "categories" | "author" | "volumes"> & {
  book_volumes?: Book["volumes"];
  author: Book["author"] | Book["author"][];
  book_categories?: { category: Book["categories"][number] | Book["categories"][number][] | null }[];
};

export function mapBook(raw: RawBook): Book {
  const { book_categories, author, book_volumes, ...rest } = raw;
  const categories = (book_categories || [])
    .flatMap((bc) => (Array.isArray(bc.category) ? bc.category : bc.category ? [bc.category] : []));
  return {
    ...rest,
    author: Array.isArray(author) ? author[0] ?? null : author ?? null,
    categories,
    volumes: [...(book_volumes || [])].sort((a, b) => a.volume_number - b.volume_number),
  } as Book;
}

function logError(scope: string, error: unknown) {
  if (error) console.error(`[queries:${scope}]`, error);
}

/** التصنيفات الرئيسية فقط (افتراضياً)، أو كل التصنيفات مع الفرعية عند all: true. */
export async function getCategories(opts: { all?: boolean } = {}): Promise<Category[]> {
  const db = getPublicClient();
  if (!db) return [];
  let q = db.from("categories").select("*");
  if (!opts.all) q = q.is("parent_id", null);
  const { data, error } = await q.order("sort_order");
  logError("categories", error);
  return (data as Category[]) || [];
}

export async function getSubcategories(parentId: number): Promise<Category[]> {
  const db = getPublicClient();
  if (!db) return [];
  const { data, error } = await db.from("categories").select("*").eq("parent_id", parentId).order("sort_order");
  logError("subcategories", error);
  return (data as Category[]) || [];
}

/** عدد الكتب المنشورة في كل تصنيف؛ التصنيف الأب يُحسب معه ما في تصنيفاته الفرعية، وقسم التعلّم ما في تصنيفه المقابل (دون تكرار). */
export async function getCategoryCounts(): Promise<Record<number, number>> {
  const db = getPublicClient();
  if (!db) return {};
  const [links, cats] = await Promise.all([
    db.from("book_categories").select("book_id, category_id, books!inner(is_published)").eq("books.is_published", true),
    db.from("categories").select("*"),
  ]);
  logError("categoryCounts", links.error);
  const all = (cats.data as Category[]) || [];
  const parentOf = new Map(all.map((c) => [c.id, c.parent_id]));
  const sectionsOf = new Map<number, number[]>();
  for (const c of all) {
    if (c.library_category_id) sectionsOf.set(c.library_category_id, [...(sectionsOf.get(c.library_category_id) || []), c.id]);
  }
  const sets = new Map<number, Set<string>>();
  const add = (cat: number, book: string) => {
    if (!sets.has(cat)) sets.set(cat, new Set());
    sets.get(cat)!.add(book);
  };
  for (const row of (links.data as { book_id: string; category_id: number }[]) || []) {
    for (const cat of [row.category_id, ...(sectionsOf.get(row.category_id) || [])]) {
      add(cat, row.book_id);
      const parent = parentOf.get(cat);
      if (parent) add(parent, row.book_id);
    }
  }
  return Object.fromEntries([...sets].map(([id, s]) => [id, s.size]));
}

export async function getCategoryBySlug(slug: string): Promise<Category | null> {
  const db = getPublicClient();
  if (!db) return null;
  const { data } = await db.from("categories").select("*").eq("slug", slug).maybeSingle();
  return (data as Category) || null;
}

export async function getCategoryById(id: number): Promise<Category | null> {
  const db = getPublicClient();
  if (!db) return null;
  const { data } = await db.from("categories").select("*").eq("id", id).maybeSingle();
  return (data as Category) || null;
}

export async function getBooks(opts: {
  sort?: BookSort;
  limit?: number;
  featured?: boolean;
}): Promise<Book[]> {
  const db = getPublicClient();
  if (!db) return [];
  let q = db.from("books").select(BOOK_SELECT).eq("is_published", true);
  if (opts.featured) q = q.eq("is_featured", true);
  if (opts.sort === "downloads") q = q.order("download_count", { ascending: false });
  else if (opts.sort === "title") q = q.order("title");
  q = q.order("created_at", { ascending: false }).limit(opts.limit ?? PAGE_SIZE);
  const { data, error } = await q;
  logError("books", error);
  return ((data as unknown as RawBook[]) || []).map(mapBook);
}

export async function getBooksByIds(ids: string[]): Promise<Book[]> {
  const db = getPublicClient();
  if (!db || ids.length === 0) return [];
  const { data, error } = await db.from("books").select(BOOK_SELECT).in("id", ids).eq("is_published", true);
  logError("booksByIds", error);
  const books = ((data as unknown as RawBook[]) || []).map(mapBook);
  const order = new Map(ids.map((id, i) => [id, i]));
  return books.sort((a, b) => (order.get(a.id) ?? 0) - (order.get(b.id) ?? 0));
}

/** البحث والتصفية مع ترقيم الصفحات (يعتمد على الدالة search_books في قاعدة البيانات). */
export async function searchBooks(opts: {
  q?: string;
  category?: string | null;
  authorId?: string | null;
  sort?: BookSort;
  page?: number;
  pageSize?: number;
}): Promise<{ books: Book[]; total: number }> {
  const db = getPublicClient();
  if (!db) return { books: [], total: 0 };
  const pageSize = opts.pageSize ?? PAGE_SIZE;
  const page = Math.max(1, opts.page ?? 1);
  const q = (opts.q || "").trim().slice(0, 200);
  const { data, error } = await db.rpc("search_books", {
    q,
    p_category: opts.category || null,
    p_author: opts.authorId || null,
    p_sort: opts.sort || (q ? "relevance" : "newest"),
    p_limit: pageSize,
    p_offset: (page - 1) * pageSize,
  });
  logError("search", error);
  const rows = (data as { id: string; total_count: number }[]) || [];
  if (rows.length === 0) return { books: [], total: 0 };
  const books = await getBooksByIds(rows.map((r) => r.id));
  return { books, total: Number(rows[0].total_count) };
}

/** شروح قسم من أقسام طلب العلم: المرتبطة به أو بأي كتاب معروض فيه. */
export async function getSectionVideos(categoryId: number): Promise<Video[]> {
  const db = getPublicClient();
  if (!db) return [];
  const { data, error } = await db.rpc("section_videos", { p_category_id: categoryId }).select(VIDEO_SELECT);
  logError("sectionVideos", error);
  return (data as unknown as Video[]) || [];
}

/** يفصل القراءات الصوتية للكتب عن شروحها. */
const splitAudio = (all: Video[]) => ({
  videos: all.filter((v) => v.kind !== "audio"),
  audio: all.filter((v) => v.kind === "audio"),
});

/** كتب القسم الموزّعة على مستوياته الثلاثة (بترتيب المشرف)، وشروحه وقراءات كتبه الصوتية مع المستوى الذي تظهر فيه. */
export async function getSectionLevels(categoryId: number) {
  const db = getPublicClient();
  if (!db) return { books: [], videos: [], audio: [] };
  const [books, videos] = await Promise.all([
    db.rpc("section_level_books", { p_category_id: categoryId }),
    getSectionVideos(categoryId),
  ]);
  logError("sectionLevels", books.error);
  const rows = (books.data as { book_id: string; level: Level }[]) || [];
  const levelOf = new Map(rows.map((r) => [r.book_id, r.level]));
  return {
    books: rows,
    ...splitAudio(videos.map((v) => ({ ...v, level: v.level ?? (v.book_id && levelOf.get(v.book_id)) ?? null }) as Video)),
  };
}

export const QUESTION_SELECT = "id, category_id, test, question, options, correct_index, explanation, sort_order, is_published";

export async function getQuizQuestions(categoryId: number, test: number): Promise<QuizQuestion[]> {
  const db = getPublicClient();
  if (!db) return [];
  const { data, error } = await db.from("quiz_questions").select(QUESTION_SELECT)
    .eq("category_id", categoryId).eq("test", test).eq("is_published", true).order("sort_order").order("created_at");
  logError("quizQuestions", error);
  return (data as QuizQuestion[]) || [];
}

/** عدد الأسئلة المنشورة في كل اختبار من اختبارات التصنيف (الفهرس رقم الاختبار). */
export async function getQuizCounts(categoryId: number): Promise<number[]> {
  const counts = [0, 0, 0, 0];
  const db = getPublicClient();
  if (!db) return counts;
  const { data, error } = await db.from("quiz_counts").select("test, published").eq("category_id", categoryId);
  logError("quizCounts", error);
  for (const r of (data as { test: number; published: number }[]) || []) counts[r.test] = r.published;
  return counts;
}

export const CARD_SELECT = "id, category_id, level, front, back, sort_order, is_published";

export async function getLearningCards(categoryId: number): Promise<LearningCard[]> {
  const db = getPublicClient();
  if (!db) return [];
  const { data, error } = await db.from("learning_cards").select(CARD_SELECT)
    .eq("category_id", categoryId).eq("is_published", true).order("sort_order").order("created_at");
  logError("learningCards", error);
  return (data as LearningCard[]) || [];
}

/** التصنيف مع أبيه، وهل هو قسم من أقسام «طلب العلم الشرعي». */
export async function getCategoryContext(slug: string) {
  const cat = await getCategoryBySlug(slug);
  if (!cat) return null;
  const parent = cat.parent_id ? await getCategoryById(cat.parent_id) : null;
  const crumbs = [
    { href: "/categories", label: "التصنيفات" },
    ...(parent ? [{ href: `/categories/${parent.slug}`, label: parent.name }] : []),
    { href: `/categories/${cat.slug}`, label: cat.name },
  ];
  return { cat, crumbs, isSubject: parent?.slug === LEARNING_SLUG };
}

export async function getBookVideos(bookId: string): Promise<{ videos: Video[]; audio: Video[] }> {
  const db = getPublicClient();
  if (!db) return { videos: [], audio: [] };
  const { data, error } = await db.from("videos").select(VIDEO_SELECT)
    .eq("book_id", bookId).eq("is_published", true).order("sort_order").order("created_at");
  logError("bookVideos", error);
  return splitAudio((data as unknown as Video[]) || []);
}

export async function getBookBySlug(slug: string): Promise<Book | null> {
  const db = getPublicClient();
  if (!db) return null;
  const { data, error } = await db
    .from("books")
    .select(BOOK_DETAIL_SELECT)
    .eq("slug", slug)
    .eq("is_published", true)
    .maybeSingle();
  logError("bookBySlug", error);
  return data ? mapBook(data as unknown as RawBook) : null;
}

export async function getRelatedBooks(book: Book, limit = 6): Promise<Book[]> {
  const db = getPublicClient();
  if (!db) return [];
  const catIds = book.categories.map((c) => c.id);
  const ids = new Set<string>();
  if (book.author_id) {
    const { data } = await db
      .from("books")
      .select("id")
      .eq("author_id", book.author_id)
      .eq("is_published", true)
      .neq("id", book.id)
      .order("download_count", { ascending: false })
      .limit(limit);
    (data || []).forEach((r) => ids.add(r.id as string));
  }
  if (ids.size < limit && catIds.length) {
    const { data } = await db
      .from("book_categories")
      .select("book_id, books!inner(is_published, download_count)")
      .in("category_id", catIds)
      .eq("books.is_published", true)
      .neq("book_id", book.id)
      .limit(limit * 3);
    for (const r of (data as { book_id: string }[]) || []) {
      if (ids.size >= limit) break;
      ids.add(r.book_id);
    }
  }
  return getBooksByIds([...ids].slice(0, limit));
}

export async function getAuthors(opts: { letter?: string; featured?: boolean; q?: string; limit?: number; page?: number }) {
  const db = getPublicClient();
  if (!db) return { authors: [] as (Author & { book_count: number })[], total: 0 };
  const pageSize = opts.limit ?? 48;
  const page = Math.max(1, opts.page ?? 1);
  let q = db.from("authors").select("*, books(count)", { count: "exact" });
  if (opts.letter) q = q.eq("first_letter", opts.letter);
  if (opts.featured) q = q.eq("is_featured", true);
  if (opts.q) {
    const { normalizeArabic } = await import("@/lib/arabic");
    q = q.ilike("name_normalized", `%${normalizeArabic(opts.q).replace(/[%_,()]/g, "")}%`);
  }
  const { data, error, count } = await q
    .order("name")
    .range((page - 1) * pageSize, page * pageSize - 1);
  logError("authors", error);
  const authors = ((data as (Author & { books: { count: number }[] })[]) || []).map(({ books, ...a }) => ({
    ...a,
    book_count: books?.[0]?.count ?? 0,
  }));
  return { authors, total: count ?? 0 };
}

export async function getAuthorBySlug(slug: string): Promise<Author | null> {
  const db = getPublicClient();
  if (!db) return null;
  const { data } = await db.from("authors").select("*").eq("slug", slug).maybeSingle();
  return (data as Author) || null;
}

export async function getLibraryStats() {
  const db = getPublicClient();
  if (!db) return { books: 0, authors: 0 };
  const [b, a] = await Promise.all([
    db.from("books").select("id", { count: "exact", head: true }).eq("is_published", true),
    db.from("authors").select("id", { count: "exact", head: true }),
  ]);
  return { books: b.count ?? 0, authors: a.count ?? 0 };
}

export async function getAuthorOptions(): Promise<{ id: string; slug: string; name: string }[]> {
  const db = getPublicClient();
  if (!db) return [];
  const { data } = await db.from("authors").select("id, slug, name").order("name").limit(2000);
  return (data as { id: string; slug: string; name: string }[]) || [];
}
