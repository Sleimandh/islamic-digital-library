import type { NextRequest } from "next/server";
import { getObject, isR2Configured } from "@/lib/r2";

/**
 * يقدّم صور الأغلفة وصور المؤلفين من R2 عبر نطاق الموقع.
 * المفاتيح فريدة (تحتوي معرّفاً عشوائياً)، لذا تُخزَّن مؤقتاً في CDN لمدة طويلة.
 */
export async function GET(_req: NextRequest, ctx: RouteContext<"/covers/[...key]">) {
  const { key: parts } = await ctx.params;
  const key = parts.map((p) => decodeURIComponent(p)).join("/");
  if (!/^(covers|authors)\/[\w\-./]+$/.test(key) || key.includes("..")) {
    return new Response("Not found", { status: 404 });
  }
  if (!isR2Configured) return new Response("Storage not configured", { status: 503 });
  try {
    const obj = await getObject(key);
    if (!obj.Body) return new Response("Not found", { status: 404 });
    return new Response(obj.Body.transformToWebStream(), {
      headers: {
        "Content-Type": obj.ContentType || "image/jpeg",
        "Cache-Control": "public, max-age=31536000, immutable",
        ...(obj.ContentLength ? { "Content-Length": String(obj.ContentLength) } : {}),
      },
    });
  } catch {
    return new Response("Not found", { status: 404 });
  }
}
