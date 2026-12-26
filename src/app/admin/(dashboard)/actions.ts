"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { parseLevel } from "@/lib/learning";
import { deleteObject } from "@/lib/r2";
import { uniqueSlug } from "@/lib/slug";
import type { Level, PlaylistItem, QuestionInput } from "@/lib/types";
import { parseYouTubeUrl, PLAYLIST_UNREADABLE } from "@/lib/youtube";
import { fetchPlaylistItems } from "@/lib/youtube-titles";

export type ActionResult = { ok: boolean; error?: string; id?: string; slug?: string; lessons?: number };

function refreshPublic() {
  revalidatePath("/", "layout");
}

const s = (v: FormDataEntryValue | null, max = 500) => {
  const t = String(v ?? "").trim().slice(0, max);
  return t || null;
};
const keyOk = (k: string | null, prefix: string) => (k && new RegExp(`^${prefix}/[\\w\\-./]+$`).test(k) ? k : null);

// ---------------------------------------------------------------- الكتب
export async function saveBook(form: FormData): Promise<ActionResult> {
  const { db } = await requireAdmin();
  const id = s(form.get("id"), 64);
  const title = s(form.get("title"), 300);
  if (!title) return { ok: false, error: "عنوان الكتاب مطلوب" };

  const pagesRaw = Number(form.get("pages"));
  const categoryIds = form.getAll("categories").map(Number).filter((n) => Number.isInteger(n) && n > 0);
  const multi = form.get("volumes_mode") === "on";
  const volumes = multi ? parseVolumes(form.get("volumes")) : [];
  if (multi && !volumes) return { ok: false, error: "بيانات المجلدات غير صالحة" };
  if (multi && !volumes!.length) return { ok: false, error: "أضف مجلداً واحداً على الأقل" };
  const fileKey = multi ? null : keyOk(s(form.get("file_key")), "books");
  const coverKey = keyOk(s(form.get("cover_key")), "covers");

  const record = {
    title,
    subtitle: s(form.get("subtitle"), 300),
    author_id: s(form.get("author_id"), 64),
    description: s(form.get("description"), 20000),
    pages: Number.isInteger(pagesRaw) && pagesRaw > 0 ? pagesRaw : null,
    language: s(form.get("language"), 50) || "العربية",
    publisher: s(form.get("publisher"), 200),
    edition: s(form.get("edition"), 100),
    file_key: fileKey,
    file_size: multi ? null : Number(form.get("file_size")) || null,
    file_name: multi ? null : s(form.get("file_name"), 300),
    cover_key: coverKey,
    is_featured: form.get("is_featured") === "on",
    is_published: form.get("is_published") === "on",
  };

  let bookId = id;
  let slug: string;
  // ملفات قديمة قد لا تعود مستخدمة بعد الحفظ (تُحذف من R2 بعد نجاح كل شيء)
  const oldKeys: (string | null)[] = [];
  if (id) {
    const { data: old } = await db.from("books").select("file_key, cover_key, title, slug, book_volumes(file_key)").eq("id", id).single();
    if (!old) return { ok: false, error: "الكتاب غير موجود" };
    slug = old.title === title ? old.slug : await uniqueSlug(db, "books", title, id);
    const { error } = await db.from("books").update({ ...record, slug }).eq("id", id);
    if (error) return { ok: false, error: error.message };
    oldKeys.push(old.file_key, old.cover_key, ...((old.book_volumes as { file_key: string }[]) || []).map((v) => v.file_key));
  } else {
    slug = await uniqueSlug(db, "books", title);
    const { data, error } = await db.from("books").insert({ ...record, slug }).select("id").single();
    if (error) return { ok: false, error: error.message };
    bookId = data.id;
  }

  // التصنيفات (يمكن إسناد الكتاب لعدة تصنيفات)
  await db.from("book_categories").delete().eq("book_id", bookId!);
  if (categoryIds.length) {
    const { error } = await db.from("book_categories").insert(categoryIds.map((category_id) => ({ book_id: bookId, category_id })));
    if (error) return { ok: false, error: error.message };
  }

  // مستوى الكتاب في كل قسم من أقسام طلب العلم المختارة (يُحفظ ترتيبه داخل المستوى)
  const levels = categoryIds.flatMap((category_id) => {
    const level = parseLevel(form.get(`level_${category_id}`));
    return level ? [{ category_id, book_id: bookId!, level }] : [];
  });
  let stale = db.from("section_book_levels").delete().eq("book_id", bookId!);
  if (levels.length) stale = stale.not("category_id", "in", `(${levels.map((l) => l.category_id).join(",")})`);
  const { error: staleErr } = await stale;
  if (staleErr) return { ok: false, error: staleErr.message };
  if (levels.length) {
    const { error } = await db.from("section_book_levels").upsert(levels);
    if (error) return { ok: false, error: error.message };
  }

  // المجلدات: تُستبدل القائمة كاملة بالترتيب المرسل (المجلد ١، ٢، …)
  const { error: delErr } = await db.from("book_volumes").delete().eq("book_id", bookId!);
  if (delErr) return { ok: false, error: delErr.message };
  if (volumes!.length) {
    const { error } = await db.from("book_volumes").insert(volumes!.map((v, i) => ({ ...v, book_id: bookId, volume_number: i + 1 })));
    if (error) return { ok: false, error: error.message };
  }

  const inUse = new Set([fileKey, coverKey, ...volumes!.map((v) => v.file_key)]);
  await Promise.all([...new Set(oldKeys)].filter((k) => k && !inUse.has(k)).map((k) => deleteObject(k)));

  refreshPublic();
  return { ok: true, id: bookId!, slug };
}

type VolumeInput = { title: string | null; file_key: string; file_size: number | null; file_name: string | null; pages: number | null };

/** قائمة المجلدات المرسلة من النموذج بصيغة JSON (null إن كانت غير صالحة). */
function parseVolumes(raw: FormDataEntryValue | null): VolumeInput[] | null {
  let list: unknown;
  try {
    list = JSON.parse(String(raw ?? "[]"));
  } catch {
    return null;
  }
  if (!Array.isArray(list) || list.length > 500) return null;
  const out: VolumeInput[] = [];
  for (const item of list as Record<string, unknown>[]) {
    const fileKey = keyOk(typeof item?.file_key === "string" ? item.file_key : null, "books");
    if (!fileKey) return null;
    const num = (v: unknown) => (Number.isInteger(Number(v)) && Number(v) > 0 ? Number(v) : null);
    out.push({
      title: s(typeof item.title === "string" ? item.title : null, 300),
      file_key: fileKey,
      file_size: num(item.file_size),
      file_name: s(typeof item.file_name === "string" ? item.file_name : null, 300),
      pages: num(item.pages),
    });
  }
  return new Set(out.map((v) => v.file_key)).size === out.length ? out : null;
}

/** إنشاء كتاب من ملف مرفوع (الرفع الجماعي). */
export async function createBookFromUpload(input: {
  title: string; file_key: string; file_size: number; file_name: string; pages: number | null;
  author_id: string | null; category_ids: number[]; is_published: boolean;
}): Promise<ActionResult> {
  const { db } = await requireAdmin();
  const title = input.title.trim().slice(0, 300);
  const fileKey = keyOk(input.file_key, "books");
  if (!title || !fileKey) return { ok: false, error: "بيانات غير صالحة" };
  const slug = await uniqueSlug(db, "books", title);
  const { data, error } = await db.from("books").insert({
    title, slug, file_key: fileKey, file_size: input.file_size || null, file_name: input.file_name.slice(0, 300),
    pages: input.pages && input.pages > 0 ? input.pages : null, author_id: input.author_id || null, is_published: input.is_published,
  }).select("id").single();
  if (error) return { ok: false, error: error.message };
  const cats = input.category_ids.filter((n) => Number.isInteger(n) && n > 0);
  if (cats.length) await db.from("book_categories").insert(cats.map((category_id) => ({ book_id: data.id, category_id })));
  refreshPublic();
  return { ok: true, id: data.id, slug };
}

export async function deleteBook(id: string): Promise<ActionResult> {
  const { db } = await requireAdmin();
  const { data: book } = await db.from("books").select("file_key, cover_key, book_volumes(file_key)").eq("id", id).single();
  const { error } = await db.from("books").delete().eq("id", id);
  if (error) return { ok: false, error: error.message };
  const volumeKeys = ((book?.book_volumes as { file_key: string }[] | undefined) || []).map((v) => v.file_key);
  await Promise.all([book?.file_key, book?.cover_key, ...volumeKeys].map((k) => deleteObject(k)));
  refreshPublic();
  return { ok: true };
}

export async function setBookFlag(id: string, flag: "is_featured" | "is_published", value: boolean): Promise<ActionResult> {
  const { db } = await requireAdmin();
  const { error } = await db.from("books").update({ [flag]: value }).eq("id", id);
  if (error) return { ok: false, error: error.message };
  refreshPublic();
  revalidatePath("/admin/books");
  return { ok: true };
}

// ---------------------------------------------------------------- المؤلفون
export async function saveAuthor(form: FormData): Promise<ActionResult> {
  const { db } = await requireAdmin();
  const id = s(form.get("id"), 64);
  const name = s(form.get("name"), 200);
  if (!name) return { ok: false, error: "اسم المؤلف مطلوب" };
  const photoKey = keyOk(s(form.get("photo_key")), "authors");
  const record = {
    name,
    full_name: s(form.get("full_name"), 400),
    birth_year: s(form.get("birth_year"), 50),
    death_year: s(form.get("death_year"), 50),
    bio: s(form.get("bio"), 30000),
    photo_key: photoKey,
    is_featured: form.get("is_featured") === "on",
  };
  if (id) {
    const { data: old } = await db.from("authors").select("name, slug, photo_key").eq("id", id).single();
    if (!old) return { ok: false, error: "المؤلف غير موجود" };
    const slug = old.name === name ? old.slug : await uniqueSlug(db, "authors", name, id);
    const { error } = await db.from("authors").update({ ...record, slug }).eq("id", id);
    if (error) return { ok: false, error: error.message };
    if (old.photo_key && old.photo_key !== photoKey) await deleteObject(old.photo_key);
    refreshPublic();
    return { ok: true, id, slug };
  }
  const slug = await uniqueSlug(db, "authors", name);
  const { data, error } = await db.from("authors").insert({ ...record, slug }).select("id").single();
  if (error) return { ok: false, error: error.message };
  refreshPublic();
  return { ok: true, id: data.id, slug };
}

/** إضافة مؤلف سريعة من نموذج الكتاب. */
export async function quickAddAuthor(name: string): Promise<ActionResult> {
  const fd = new FormData();
  fd.set("name", name);
  return saveAuthor(fd);
}

export async function deleteAuthor(id: string): Promise<ActionResult> {
  const { db } = await requireAdmin();
  const { data: a } = await db.from("authors").select("photo_key").eq("id", id).single();
  const { error } = await db.from("authors").delete().eq("id", id);
  if (error) return { ok: false, error: error.message };
  await deleteObject(a?.photo_key);
  refreshPublic();
  return { ok: true };
}

// ---------------------------------------------------------------- الشروح المرئية
export async function saveVideo(form: FormData): Promise<ActionResult> {
  const { db } = await requireAdmin();
  const id = s(form.get("id"), 64);
  const kind = form.get("kind") === "audio" ? "audio" : "explanation";
  let title = s(form.get("title"), 300);
  if (!title && kind === "explanation") return { ok: false, error: "عنوان الشرح مطلوب" };
  const ref = parseYouTubeUrl(s(form.get("url"), 500) || "");
  if (!ref) return { ok: false, error: "رابط يوتيوب غير صالح" };
  if (ref.youtube_id && form.get("scope") === "video") ref.playlist_id = null;
  const category_id = Number(form.get("category_id")) || null;
  const book_id = s(form.get("book_id"), 64);
  if (kind === "audio" && !book_id) return { ok: false, error: "اختر الكتاب المسموع" };
  if (!title) {
    const { data } = await db.from("books").select("title").eq("id", book_id!).maybeSingle();
    if (!data) return { ok: false, error: "الكتاب غير موجود" };
    title = data.title as string;
  }
  if (!category_id && !book_id) return { ok: false, error: "اختر قسماً أو كتاباً يظهر فيه الشرح" };

  // معرّفات الدروس يقرؤها متصفح المشرف من مشغّل يوتيوب؛ وإن لم تصل لم تُمَس الدروس المحفوظة لنفس القائمة
  let playlist: { playlist_items?: PlaylistItem[] | null } = {};
  if (ref.playlist_id) {
    const items = await fetchPlaylistItems(form.getAll("lesson"));
    if (items.length) playlist = { playlist_items: items };
    else if (id) {
      const { data } = await db.from("videos").select("playlist_id").eq("id", id).maybeSingle();
      if (data?.playlist_id !== ref.playlist_id) playlist = { playlist_items: null };
    }
  } else playlist = { playlist_items: null };

  const record = {
    ...ref, ...playlist, kind, title, category_id, book_id,
    scholar: s(form.get("scholar"), 200),
    level: parseLevel(form.get("level")),
    sort_order: Math.trunc(Number(form.get("sort_order"))) || 0,
    is_published: form.get("is_published") === "on",
  };
  const { error } = id
    ? await db.from("videos").update(record).eq("id", id)
    : await db.from("videos").insert(record);
  if (error) return { ok: false, error: error.message };
  refreshPublic();
  return { ok: true, lessons: playlist.playlist_items?.length };
}

/** يعيد قراءة دروس قائمة التشغيل، لإظهار ما أضافه صاحبها بعد الحفظ. */
export async function refreshPlaylist(id: string, playlistId: string, lessonIds: string[]): Promise<ActionResult> {
  const { db } = await requireAdmin();
  const items = await fetchPlaylistItems(lessonIds);
  if (!items.length) return { ok: false, error: PLAYLIST_UNREADABLE };
  const { error } = await db.from("videos").update({ playlist_items: items }).eq("id", id).eq("playlist_id", playlistId);
  if (error) return { ok: false, error: error.message };
  refreshPublic();
  return { ok: true, lessons: items.length };
}

export async function setVideoPublished(id: string, value: boolean): Promise<ActionResult> {
  const { db } = await requireAdmin();
  const { error } = await db.from("videos").update({ is_published: value }).eq("id", id);
  if (error) return { ok: false, error: error.message };
  refreshPublic();
  return { ok: true };
}

export async function deleteVideo(id: string): Promise<ActionResult> {
  const { db } = await requireAdmin();
  const { error } = await db.from("videos").delete().eq("id", id);
  if (error) return { ok: false, error: error.message };
  refreshPublic();
  return { ok: true };
}

// ---------------------------------------------------------------- مستويات الكتب في أقسام طلب العلم
/** يضع الكتاب في مستوى من القسم (null يزيله من المستويات). الكتاب من خارج القسم يُضاف إليه أولاً. */
export async function setBookLevel(categoryId: number, bookId: string, level: number | null, addToSection = false): Promise<ActionResult> {
  const { db } = await requireAdmin();
  if (level === null) {
    const { error } = await db.from("section_book_levels").delete().eq("category_id", categoryId).eq("book_id", bookId);
    if (error) return { ok: false, error: error.message };
  } else {
    if (!parseLevel(level)) return { ok: false, error: "مستوى غير صالح" };
    if (addToSection) {
      const { error } = await db.from("book_categories").upsert({ book_id: bookId, category_id: categoryId }, { ignoreDuplicates: true });
      if (error) return { ok: false, error: error.message };
    }
    const { error } = await db.from("section_book_levels").upsert({ category_id: categoryId, book_id: bookId, level });
    if (error) return { ok: false, error: error.message };
  }
  refreshPublic();
  return { ok: true };
}

export async function setBookLevelOrder(categoryId: number, bookId: string, order: number): Promise<ActionResult> {
  const { db } = await requireAdmin();
  const { error } = await db.from("section_book_levels").update({ sort_order: Math.trunc(order) || 0 }).eq("category_id", categoryId).eq("book_id", bookId);
  if (error) return { ok: false, error: error.message };
  refreshPublic();
  return { ok: true };
}

// ---------------------------------------------------------------- أسئلة الاختبارات
function cleanQuestion(q: QuestionInput): QuestionInput | string {
  const question = String(q.question ?? "").trim();
  const options = (Array.isArray(q.options) ? q.options : []).map((o) => String(o ?? "").trim());
  const explanation = String(q.explanation ?? "").trim() || null;
  if (!question) return "نص السؤال مطلوب";
  if (question.length > 1000) return "نص السؤال أطول من ١٠٠٠ حرف";
  if (options.length < 2 || options.length > 6 || options.some((o) => !o)) return "لكل سؤال من خيارين إلى ستة خيارات غير فارغة";
  if (!Number.isInteger(q.correct_index) || q.correct_index < 0 || q.correct_index >= options.length) return "حدّد الجواب الصحيح";
  if (explanation && explanation.length > 2000) return "الشرح أطول من ٢٠٠٠ حرف";
  return { question, options, correct_index: q.correct_index, explanation };
}

export async function addQuestions(categoryId: number, test: number, list: QuestionInput[]): Promise<ActionResult> {
  const { db } = await requireAdmin();
  if (!Array.isArray(list) || !list.length || list.length > 500) return { ok: false, error: "أضف من سؤال واحد إلى ٥٠٠ سؤال في المرة" };
  const { data: last } = await db.from("quiz_questions").select("sort_order")
    .eq("category_id", categoryId).eq("test", test).order("sort_order", { ascending: false }).limit(1).maybeSingle();
  const next = (last?.sort_order ?? 0) + 1;
  const rows = [];
  for (const [i, raw] of list.entries()) {
    const q = cleanQuestion(raw);
    if (typeof q === "string") return { ok: false, error: list.length > 1 ? `السؤال ${i + 1}: ${q}` : q };
    rows.push({ ...q, category_id: categoryId, test, sort_order: next + i });
  }
  const { error } = await db.from("quiz_questions").insert(rows);
  if (error) return { ok: false, error: error.message };
  refreshPublic();
  return { ok: true };
}

export async function updateQuestion(id: string, raw: QuestionInput, order: number): Promise<ActionResult> {
  const { db } = await requireAdmin();
  const q = cleanQuestion(raw);
  if (typeof q === "string") return { ok: false, error: q };
  const { error } = await db.from("quiz_questions").update({ ...q, sort_order: Math.trunc(order) || 0 }).eq("id", id);
  if (error) return { ok: false, error: error.message };
  refreshPublic();
  return { ok: true };
}

// ---------------------------------------------------------------- البطاقات التعليمية
type CardInput = { front: string; back: string };
function cleanCard(c: CardInput): CardInput | string {
  const front = String(c.front ?? "").trim();
  const back = String(c.back ?? "").trim();
  if (!front || !back) return "وجه البطاقة وظهرها مطلوبان";
  if (front.length > 500) return "وجه البطاقة أطول من ٥٠٠ حرف";
  if (back.length > 2000) return "ظهر البطاقة أطول من ٢٠٠٠ حرف";
  return { front, back };
}

export async function addCards(categoryId: number, level: Level | null, list: CardInput[]): Promise<ActionResult> {
  const { db } = await requireAdmin();
  if (!Array.isArray(list) || !list.length || list.length > 500) return { ok: false, error: "أضف من بطاقة واحدة إلى ٥٠٠ بطاقة في المرة" };
  const { data: last } = await db.from("learning_cards").select("sort_order")
    .eq("category_id", categoryId).order("sort_order", { ascending: false }).limit(1).maybeSingle();
  const next = (last?.sort_order ?? 0) + 1;
  const rows = [];
  for (const [i, raw] of list.entries()) {
    const c = cleanCard(raw);
    if (typeof c === "string") return { ok: false, error: list.length > 1 ? `البطاقة ${i + 1}: ${c}` : c };
    rows.push({ ...c, category_id: categoryId, level: parseLevel(level), sort_order: next + i });
  }
  const { error } = await db.from("learning_cards").insert(rows);
  if (error) return { ok: false, error: error.message };
  refreshPublic();
  return { ok: true };
}

export async function updateCard(id: string, level: Level | null, raw: CardInput, order: number): Promise<ActionResult> {
  const { db } = await requireAdmin();
  const c = cleanCard(raw);
  if (typeof c === "string") return { ok: false, error: c };
  const { error } = await db.from("learning_cards").update({ ...c, level: parseLevel(level), sort_order: Math.trunc(order) || 0 }).eq("id", id);
  if (error) return { ok: false, error: error.message };
  refreshPublic();
  return { ok: true };
}

// الأسئلة والبطاقات تشترك في النشر والحذف
const STUDY_TABLES = { question: "quiz_questions", card: "learning_cards" } as const;
export type StudyKind = keyof typeof STUDY_TABLES;

export async function setStudyItemPublished(kind: StudyKind, id: string, value: boolean): Promise<ActionResult> {
  const { db } = await requireAdmin();
  if (!Object.hasOwn(STUDY_TABLES, kind)) return { ok: false, error: "طلب غير صالح" };
  const { error } = await db.from(STUDY_TABLES[kind]).update({ is_published: value }).eq("id", id);
  if (error) return { ok: false, error: error.message };
  refreshPublic();
  return { ok: true };
}

export async function deleteStudyItem(kind: StudyKind, id: string): Promise<ActionResult> {
  const { db } = await requireAdmin();
  if (!Object.hasOwn(STUDY_TABLES, kind)) return { ok: false, error: "طلب غير صالح" };
  const { error } = await db.from(STUDY_TABLES[kind]).delete().eq("id", id);
  if (error) return { ok: false, error: error.message };
  refreshPublic();
  return { ok: true };
}

// ---------------------------------------------------------------- الرسائل
export async function setMessageRead(id: number, read: boolean) {
  const { db } = await requireAdmin();
  await db.from("contact_messages").update({ is_read: read }).eq("id", id);
  revalidatePath("/admin/messages");
}

export async function deleteMessage(id: number) {
  const { db } = await requireAdmin();
  await db.from("contact_messages").delete().eq("id", id);
  revalidatePath("/admin/messages");
}
