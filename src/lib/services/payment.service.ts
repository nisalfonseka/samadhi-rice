import { prisma } from "@/lib/db";
import { onlinePaymentDiscount } from "@/lib/pricing";
import { payhereAmount, lookupPayherePayment } from "@/lib/payhere";
import { notifyOrderPlaced } from "@/lib/services/order.service";

/*
  One place that changes an order because of a PayHere card payment, whether
  the news came from PayHere's notify call or from asking its Merchant API.
  Both sources are verified before they reach here (signature / our own
  authenticated API call), and every path is safe to run twice.
*/

export type CardResult = {
  kind: "success" | "pending" | "cancelled" | "failed" | "chargedback";
  paymentId: string;
  amount: string; // "882.00"
  currency: string;
  info: string; // "VISA ****1292"
  message?: string;
  source: "notify" | "lookup";
};

type Outcome = "paid" | "ignored" | "rejected" | "updated";

const log = (orderNo: string, action: string, detail?: string) =>
  prisma.activityLog
    .create({ data: { actorName: "PayHere", action, entity: orderNo, detail } })
    .catch(() => null);

/** What a card payment for this order should be, even if it was since switched to cash. */
function cardTotal(o: { subtotal: number; deliveryFee: number }) {
  return o.subtotal - onlinePaymentDiscount(o.subtotal) + o.deliveryFee;
}

export async function applyCardResult(orderNo: string, r: CardResult): Promise<Outcome> {
  const order = await prisma.order.findUnique({ where: { orderNo } });
  if (!order) return "rejected";

  if (r.kind === "success") {
    // The customer chose "pay cash instead" but the card payment went through
    // anyway (two tabs, a slow bank). The money is real: put the order back
    // to card so nobody collects cash a second time.
    const switchedToCash = order.paymentMethod === "COD";
    const expected = payhereAmount(switchedToCash ? cardTotal(order) : order.total);
    if (r.currency !== "LKR" || r.amount !== expected) {
      await log(order.orderNo, "Payment amount mismatch — check PayHere", `PayHere ${r.currency} ${r.amount}, expected LKR ${expected} · ref ${r.paymentId}`);
      return "rejected";
    }

    if (order.paymentStatus === "PAID") {
      if (order.paymentRef && r.paymentId && order.paymentRef !== r.paymentId) {
        await log(order.orderNo, "Second card payment for a paid order — refund one in PayHere", `refs ${order.paymentRef} and ${r.paymentId}`);
      }
      return "ignored";
    }

    const discount = switchedToCash ? onlinePaymentDiscount(order.subtotal) : order.discount;
    const total = switchedToCash ? cardTotal(order) : order.total;
    const res = await prisma.order.updateMany({
      where: { id: order.id, NOT: { paymentStatus: "PAID" } },
      data: {
        paymentMethod: "PAYHERE",
        paymentStatus: "PAID",
        discount,
        total,
        amountPaid: total,
        paymentRef: r.paymentId || null,
        paymentInfo: r.info,
        paidAt: new Date(),
      },
    });
    if (res.count !== 1) return "ignored"; // another request got there first

    const via = r.source === "lookup" ? " (confirmed with PayHere)" : "";
    await log(order.orderNo, `Card payment received${via}`, `${r.info} · ref ${r.paymentId}`);

    if (order.status === "CANCELLED") {
      await log(order.orderNo, "Paid after the order was cancelled — refund in PayHere or reopen the order");
    } else if (switchedToCash) {
      // they already got the "order placed" messages when switching
      await log(order.orderNo, "Card payment arrived after switching to cash — do NOT collect cash");
    } else {
      const paid = await prisma.order.findUnique({ where: { id: order.id }, include: { items: true } });
      if (paid) await notifyOrderPlaced(paid);
    }
    return "paid";
  }

  if (r.kind === "cancelled" || r.kind === "failed") {
    await prisma.order.updateMany({
      where: { id: order.id, paymentMethod: "PAYHERE", NOT: { paymentStatus: "PAID" } },
      data: { paymentStatus: "FAILED", paymentInfo: r.message || r.kind },
    });
    await log(order.orderNo, `Card payment ${r.kind}`, r.message);
    return "updated";
  }

  if (r.kind === "chargedback") {
    await prisma.order.update({
      where: { id: order.id },
      data: { paymentStatus: "REFUNDED", amountPaid: 0, paymentInfo: `Chargeback · ${r.info}` },
    });
    await log(order.orderNo, "Card payment charged back", r.message);
    return "updated";
  }

  await log(order.orderNo, "Card payment pending", r.message);
  return "ignored";
}

/* Don't ask PayHere about the same order more than once every few seconds
   (the "confirming" page refreshes every 3s). Per server instance. */
const lastAsked = new Map<string, number>();

/**
 * For a card order we haven't seen paid yet, ask PayHere directly. Returns
 * true when the order is (now) paid. Never throws; if the Merchant API isn't
 * available we simply keep waiting for the notify call.
 */
export async function reconcileCardPayment(order: {
  orderNo: string;
  paymentMethod: string;
  paymentStatus: string;
}): Promise<boolean> {
  if (order.paymentStatus === "PAID") return true;
  if (order.paymentMethod !== "PAYHERE") return false;

  const now = Date.now();
  if (now - (lastAsked.get(order.orderNo) ?? 0) < 2500) return false;
  lastAsked.set(order.orderNo, now);
  if (lastAsked.size > 500) lastAsked.clear();

  const found = await lookupPayherePayment(order.orderNo);
  if (!found?.found) return false;
  const outcome = await applyCardResult(order.orderNo, {
    kind: "success",
    paymentId: found.paymentId,
    amount: found.amount,
    currency: found.currency,
    info: found.info,
    source: "lookup",
  }).catch((e) => {
    console.error("[payhere] reconcile failed", order.orderNo, e);
    return "rejected" as const;
  });
  return outcome === "paid" || outcome === "ignored";
}
