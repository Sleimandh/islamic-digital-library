import { NextResponse, type NextRequest } from "next/server";
import { downloadFileName, getBookFile, parseVolume } from "@/lib/book-file";
import { isR2Configured, presignDownload } from "@/lib/r2";

export const dynamic = "force-dynamic";

/** عرض الكتاب داخل المتصفح (Content-Disposition: inline) للقارئ المدمج. */
export async function GET(req: NextRequest, ctx: RouteContext<"/api/read/[id]">) {
  const { id } = await ctx.params;
  const book = await getBookFile(id, parseVolume(req.nextUrl.searchParams.get("v")));
  if (!book) return NextResponse.json({ error: "الكتاب غير موجود" }, { status: 404 });
  if (!isR2Configured) return NextResponse.json({ error: "التخزين غير مهيأ" }, { status: 503 });
  const url = await presignDownload(book.file_key, downloadFileName(book.title, book.volume), "inline", 6 * 60 * 60);
  return NextResponse.redirect(url, { status: 302, headers: { "Cache-Control": "no-store", "X-Robots-Tag": "noindex" } });
}
