"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { deleteObject } from "@/lib/r2";
import { uniqueSlug } from "@/lib/slug";
import { parseYouTubeUrl } from "@/lib/youtube";

export type ActionResult = { ok: boolean; error?: string; id?: string; slug?: string };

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
  const title = s(form.get("title"), 300);
  if (!title) return { ok: false, error: "عنوان الشرح مطلوب" };
  const ref = parseYouTubeUrl(s(form.get("url"), 500) || "");
  if (!ref) return { ok: false, error: "رابط يوتيوب غير صالح" };
  const category_id = Number(form.get("category_id")) || null;
  const book_id = s(form.get("book_id"), 64);
  if (!category_id && !book_id) return { ok: false, error: "اختر قسماً أو كتاباً يظهر فيه الشرح" };

  const record = {
    ...ref, title, category_id, book_id,
    scholar: s(form.get("scholar"), 200),
    sort_order: Math.trunc(Number(form.get("sort_order"))) || 0,
    is_published: form.get("is_published") === "on",
  };
  const { error } = id
    ? await db.from("videos").update(record).eq("id", id)
    : await db.from("videos").insert(record);
  if (error) return { ok: false, error: error.message };
  refreshPublic();
  return { ok: true };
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
