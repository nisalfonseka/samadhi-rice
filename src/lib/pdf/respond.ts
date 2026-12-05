import { InvoiceDocument, type DocOrder } from "@/lib/pdf/Invoice";
import { ReceiptDocument } from "@/lib/pdf/Receipt";
import { renderPdf, safeFilename } from "@/lib/pdf/render";
import { getShopIdentity } from "@/lib/services/shop-identity.service";

export type DocKind = "invoice" | "receipt";

/** Renders invoices (A4) or parcel receipts (A4, label in the top half) for one or more orders. */
export async function pdfResponse(kind: DocKind, orders: DocOrder[]) {
  const shop = await getShopIdentity();
  const element =
    kind === "invoice"
      ? InvoiceDocument({ orders, shop })
      : ReceiptDocument({ orders, shop });
  const buffer = await renderPdf(element);

  const base = kind === "invoice" ? "Invoice" : "Receipt";
  const filename =
    orders.length === 1
      ? `${base}-${safeFilename(orders[0].orderNo)}.pdf`
      : `${base}s-${new Date().toISOString().slice(0, 10)}.pdf`;

  return new Response(new Uint8Array(buffer), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `inline; filename="${filename}"`,
      "Cache-Control": "no-store",
    },
  });
}
