import { getAdminSession } from "@/lib/admin-guard";
import { getOrdersByIds } from "@/lib/services/admin.service";
import { pdfResponse } from "@/lib/pdf/respond";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await getAdminSession())) return new Response("Unauthorized", { status: 403 });
  const { id } = await params;
  const orders = await getOrdersByIds([id]);
  if (orders.length === 0) return new Response("Not found", { status: 404 });
  return pdfResponse("invoice", orders);
}
