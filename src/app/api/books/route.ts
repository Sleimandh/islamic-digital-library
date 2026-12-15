import { NextResponse, type NextRequest } from "next/server";
import { getBooksByIds } from "@/lib/queries";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** يُستخدم لصفحة المفضلة (المعرّفات محفوظة في localStorage). */
export async function GET(req: NextRequest) {
  const ids = (req.nextUrl.searchParams.get("ids") || "").split(",").filter((id) => UUID.test(id)).slice(0, 200);
  const books = await getBooksByIds(ids);
  return NextResponse.json(
    { books },
    { headers: { "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300" } },
  );
}
