import { NextResponse, type NextRequest } from "next/server";
import { downloadFileName, getBookFile, parseVolume, isBot } from "@/lib/book-file";
import { isR2Configured, presignDownload } from "@/lib/r2";
import { getPublicClient } from "@/lib/supabase/public";

export const dynamic = "force-dynamic";

/**
 * تحميل الكتاب: يسجّل التحميل ثم يحوّل إلى رابط R2 موقّع قصير الأجل
 * مع Content-Disposition: attachment ليُحفظ الملف مباشرة.
 * الملف يُخدَّم من R2 مباشرة، فيدعم الملفات الكبيرة والتحميلات المتزامنة.
 */
export async function GET(req: NextRequest, ctx: RouteContext<"/api/download/[id]">) {
  const { id } = await ctx.params;
  const book = await getBookFile(id, parseVolume(req.nextUrl.searchParams.get("v")));
  if (!book) return NextResponse.json({ error: "الكتاب غير موجود" }, { status: 404 });
  if (!isR2Configured) return NextResponse.json({ error: "التخزين غير مهيأ" }, { status: 503 });

  const url = await presignDownload(book.file_key, downloadFileName(book.title, book.volume), "attachment");

  // لا نحتسب تحميلات الزواحف، ولا نسمح لفشل العداد بتعطيل التحميل
  if (!isBot(req.headers.get("user-agent"))) {
    const country = req.headers.get("x-vercel-ip-country");
    try {
      await getPublicClient()?.rpc("register_download", { p_book_id: book.id, p_country: country });
    } catch (e) {
      console.error("register_download failed", e);
    }
  }

  return NextResponse.redirect(url, {
    status: 302,
    headers: { "Cache-Control": "no-store", "X-Robots-Tag": "noindex" },
  });
}
