import { verifyNotifySignature, PAYHERE_STATUS } from "@/lib/payhere";
import { applyCardResult } from "@/lib/services/payment.service";

export const dynamic = "force-dynamic";

/*
  PayHere's server-to-server payment notification (notify_url).
  This (or our own Merchant API lookup, see payment.service) — never the
  browser returning to our site — is what marks an order paid.
  Sent as application/x-www-form-urlencoded. Must be reachable from the public
  internet, so it cannot be tested on plain localhost (use a tunnel or deploy).
*/

export async function POST(req: Request) {
  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return new Response("bad request", { status: 400 });
  }
  const f = (k: string) => String(form.get(k) ?? "").slice(0, 200);

  const p = {
    merchant_id: f("merchant_id"),
    order_id: f("order_id"),
    payment_id: f("payment_id"),
    payhere_amount: f("payhere_amount"),
    payhere_currency: f("payhere_currency"),
    status_code: f("status_code"),
    md5sig: f("md5sig"),
    method: f("method"),
    status_message: f("status_message"),
    card_no: f("card_no"),
  };

  if (!verifyNotifySignature(p)) {
    console.warn("[payhere] rejected notification with a bad signature", p.order_id);
    return new Response("invalid signature", { status: 400 });
  }

  const kind = PAYHERE_STATUS[p.status_code as keyof typeof PAYHERE_STATUS] ?? "pending";
  const tail = p.card_no.replace(/\D/g, "").slice(-4);
  const outcome = await applyCardResult(p.order_id, {
    kind,
    paymentId: p.payment_id,
    amount: p.payhere_amount,
    currency: p.payhere_currency,
    info: `${p.method || "Card"}${tail ? ` ****${tail}` : ""}`,
    message: p.status_message,
    source: "notify",
  });

  // 200 for anything we've recorded, so PayHere doesn't keep retrying
  return outcome === "rejected"
    ? new Response("rejected", { status: 400 })
    : new Response("OK");
}
