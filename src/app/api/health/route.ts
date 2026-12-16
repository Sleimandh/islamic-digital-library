import { HeadBucketCommand } from "@aws-sdk/client-s3";
import { NextResponse } from "next/server";
import { R2_BUCKET, isR2Configured, r2 } from "@/lib/r2";
import { getPublicClient } from "@/lib/supabase/public";

export const dynamic = "force-dynamic";

/** فحص سريع لاتصال قاعدة البيانات والتخزين (لا يكشف أي بيانات سرية). */
export async function GET() {
  let database = false;
  let storage = false;
  try {
    const { error } = await getPublicClient()!.from("categories").select("id", { head: true, count: "exact" });
    database = !error;
  } catch {}
  if (isR2Configured) {
    try {
      await r2().send(new HeadBucketCommand({ Bucket: R2_BUCKET }));
      storage = true;
    } catch {}
  }
  return NextResponse.json({ database, storage, storageConfigured: isR2Configured }, { headers: { "Cache-Control": "no-store" } });
}
