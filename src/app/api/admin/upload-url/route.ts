import { NextResponse, type NextRequest } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { isR2Configured, presignUpload } from "@/lib/r2";

const KINDS = {
  pdf: { prefix: "books", types: ["application/pdf"], max: 2 * 1024 * 1024 * 1024, ext: "pdf" },
  cover: { prefix: "covers", types: ["image/jpeg", "image/png", "image/webp"], max: 10 * 1024 * 1024, ext: "" },
  author: { prefix: "authors", types: ["image/jpeg", "image/png", "image/webp"], max: 10 * 1024 * 1024, ext: "" },
} as const;

const IMG_EXT: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };

/**
 * يُصدر رابط رفع موقّعاً (PUT) لرفع الملف مباشرة من متصفح المشرف إلى R2.
 * لا تمر الملفات عبر Vercel، فلا يوجد حد لحجم الطلب، ولا تُكشف مفاتيح R2.
 */
export async function POST(req: NextRequest) {
  try {
    await requireAdmin();
  } catch {
    return NextResponse.json({ error: "غير مصرّح" }, { status: 401 });
  }
  if (!isR2Configured) return NextResponse.json({ error: "Cloudflare R2 غير مهيأ" }, { status: 503 });

  const body = (await req.json().catch(() => null)) as { kind?: string; contentType?: string; size?: number } | null;
  const kind = KINDS[(body?.kind || "") as keyof typeof KINDS];
  const contentType = body?.contentType || "";
  if (!kind) return NextResponse.json({ error: "نوع غير معروف" }, { status: 400 });
  if (!(kind.types as readonly string[]).includes(contentType)) return NextResponse.json({ error: "صيغة الملف غير مدعومة" }, { status: 400 });
  if (!body?.size || body.size > kind.max) return NextResponse.json({ error: "حجم الملف غير مسموح" }, { status: 400 });

  const now = new Date();
  const ext = kind.ext || IMG_EXT[contentType];
  const key = `${kind.prefix}/${now.getUTCFullYear()}/${String(now.getUTCMonth() + 1).padStart(2, "0")}/${crypto.randomUUID()}.${ext}`;
  const url = await presignUpload(key, contentType);
  return NextResponse.json({ key, url });
}
