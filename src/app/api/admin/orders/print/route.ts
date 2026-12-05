import { getAdminSession } from "@/lib/admin-guard";
import { getOrdersByIds } from "@/lib/services/admin.service";
import { pdfResponse } from "@/lib/pdf/respond";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/** Batch print: /api/admin/orders/print?type=receipt|invoice&ids=a,b,c */
export async function GET(req: Request) {
  if (!(await getAdminSession())) return new Response("Unauthorized", { status: 403 });
  const { searchParams } = new URL(req.url);
  const kind = searchParams.get("type") === "invoice" ? "invoice" : "receipt";
  const ids = (searchParams.get("ids") ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  const orders = await getOrdersByIds(ids);
  if (orders.length === 0) return new Response("No orders selected.", { status: 404 });
  return pdfResponse(kind, orders);
}
