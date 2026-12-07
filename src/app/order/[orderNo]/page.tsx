import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getOrderByNo } from "@/lib/services/order.service";
import { formatLKR } from "@/lib/pricing";
import { getSettings } from "@/lib/services/settings.service";
import PaymentPoller from "./PaymentPoller";
import { payCashInstead } from "./actions";
import { reconcileCardPayment } from "@/lib/services/payment.service";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Order confirmed",
  robots: { index: false },
};

const STEPS = [
  { title: "Order received", body: "We've got your order and the mill has been notified." },
  { title: "Milled & packed", body: "Your rice is milled fresh and sealed the same day." },
  { title: "Out for delivery", body: "We'll call before we arrive at your door." },
  { title: "Pay on delivery", body: "Hand over the cash to our delivery partner. Done!" },
];

export default async function OrderConfirmationPage({
  params,
  searchParams,
}: {
  params: Promise<{ orderNo: string }>;
  searchParams: Promise<{ payment?: string }>;
}) {
  const { orderNo } = await params;
  const { payment } = await searchParams;
  const [found, settings] = await Promise.all([
    getOrderByNo(orderNo).catch(() => null),
    getSettings(),
  ]);
  if (!found) notFound();

  // A card order we haven't seen paid: ask PayHere directly, in case its
  // notify call is late or can't reach us. Re-read if that just paid it.
  let order = found;
  if (order.paymentMethod === "PAYHERE" && order.paymentStatus !== "PAID" && order.status !== "CANCELLED") {
    if (await reconcileCardPayment(order)) order = (await getOrderByNo(orderNo)) ?? order;
  }

  const card = order.paymentMethod === "PAYHERE";
  const paid = order.paymentStatus === "PAID";
  // cod: normal order · paid: card cleared · confirming: back from PayHere,
  // waiting for its server notice · unpaid: card payment not completed
  const view = !card
    ? "cod"
    : paid
      ? "paid"
      : payment === "return" && order.paymentStatus === "PENDING"
        ? "confirming"
        : "unpaid";
  const canRetry = view === "unpaid" && order.status === "PENDING";
  const steps = view === "paid"
    ? [...STEPS.slice(0, 3), { title: "Already paid", body: "Paid by card — nothing to pay on delivery." }]
    : STEPS;

  return (
    <div className="bg-paper min-h-screen">
      <div className="mx-auto max-w-3xl px-5 pb-24 pt-32 sm:px-8 sm:pt-36">
        {/* header — depends on payment state */}
        <div className="flex flex-col items-center text-center">
          {view === "cod" || view === "paid" ? (
            <>
              <span className="grid h-16 w-16 place-items-center rounded-full bg-paddy-700 text-rice-50">
                <svg viewBox="0 0 24 24" className="h-8 w-8" fill="none" aria-hidden>
                  <path d="m5 12.5 4 4 10-10" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </span>
              <p className="kicker mt-6 text-clay-500">Thank you</p>
              <h1 className="mt-3 font-display text-[clamp(2rem,4vw,3rem)] font-medium text-husk">
                {view === "paid" ? "Payment received" : "Your order is placed"}
              </h1>
              <p className="mt-3 text-husk-soft">
                Order <span className="font-semibold text-husk">{order.orderNo}</span> ·
                we&apos;ll be in touch on {order.phone} shortly.
              </p>
            </>
          ) : view === "confirming" ? (
            <>
              <span className="grid h-16 w-16 place-items-center rounded-full bg-rice-200">
                <span className="h-7 w-7 animate-spin rounded-full border-[3px] border-paddy-900 border-t-transparent" aria-hidden />
              </span>
              <h1 className="mt-6 font-display text-[clamp(1.8rem,4vw,2.6rem)] font-medium text-husk">
                Confirming your payment…
              </h1>
              <p className="mt-3 text-husk-soft">
                Order <span className="font-semibold text-husk">{order.orderNo}</span> · this usually takes a few seconds.
              </p>
              <PaymentPoller />
            </>
          ) : (
            <>
              <span className="grid h-16 w-16 place-items-center rounded-full bg-amber-100 text-2xl font-semibold text-amber-800" aria-hidden>
                !
              </span>
              <h1 className="mt-6 font-display text-[clamp(1.8rem,4vw,2.6rem)] font-medium text-husk">
                Payment not completed
              </h1>
              <p className="mt-3 max-w-md text-husk-soft">
                Order <span className="font-semibold text-husk">{order.orderNo}</span>{" "}
                is saved, but the card
                payment didn&apos;t go through. No money was taken.
              </p>
              {canRetry && (
                <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                  <Link
                    href={`/pay/${order.orderNo}`}
                    className="rounded-full bg-paddy-900 px-6 py-3 text-sm font-medium text-white transition-colors hover:bg-paddy-950"
                  >
                    Try paying again · {formatLKR(order.total)}
                  </Link>
                  {settings.codEnabled && (
                    <form action={payCashInstead}>
                      <input type="hidden" name="orderNo" value={order.orderNo} />
                      <button
                        type="submit"
                        className="rounded-full border border-husk/20 px-6 py-3 text-sm font-medium text-husk transition-colors hover:border-husk/50"
                      >
                        Pay cash on delivery instead · {formatLKR(order.subtotal + order.deliveryFee)}
                      </button>
                    </form>
                  )}
                </div>
              )}
              {canRetry && settings.codEnabled && order.discount > 0 && (
                <p className="mt-2 text-xs text-husk-soft">The 5% card discount only applies to card payments.</p>
              )}
            </>
          )}
        </div>

        {/* order card */}
        <div className="mt-10 rounded-3xl border border-husk/10 bg-rice-50 p-6 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-husk/10 pb-5">
            <div>
              <p className="text-xs uppercase tracking-widest text-husk-soft">Order</p>
              <p className="font-display text-lg text-husk">{order.orderNo}</p>
            </div>
            <span className="rounded-full bg-harvest-500/15 px-3 py-1 text-sm font-medium text-harvest-700">
              {card
                ? paid
                  ? `Paid by card${order.paymentInfo ? ` · ${order.paymentInfo}` : ""}`
                  : "Card payment · not paid yet"
                : `Cash on delivery · ${order.status.toLowerCase()}`}
            </span>
          </div>

          <ul className="divide-y divide-husk/10">
            {order.items.map((it) => (
              <li key={it.id} className="flex items-center justify-between gap-3 py-4">
                <div>
                  <p className="font-medium text-husk">{it.name}</p>
                  <p className="text-sm text-husk-soft">
                    {it.weightKg}kg × {it.quantity}
                  </p>
                </div>
                <span className="font-semibold text-husk">
                  {formatLKR(it.unitPrice * it.quantity)}
                </span>
              </li>
            ))}
          </ul>

          <dl className="space-y-1.5 border-t border-husk/10 pt-4 text-sm">
            <div className="flex justify-between text-husk-soft"><dt>Subtotal</dt><dd>{formatLKR(order.subtotal)}</dd></div>
            {order.discount > 0 && (
              <div className="flex justify-between text-paddy-700"><dt>Card payment discount (5%)</dt><dd>− {formatLKR(order.discount)}</dd></div>
            )}
            <div className="flex justify-between text-husk-soft"><dt>Delivery</dt><dd>{order.deliveryFee === 0 ? "Free" : formatLKR(order.deliveryFee)}</dd></div>
            <div className="flex justify-between pt-2 font-display text-xl text-husk"><dt>{paid ? "Total paid" : "Total to pay"}</dt><dd>{formatLKR(order.total)}</dd></div>
          </dl>
        </div>

        {/* delivery + next steps */}
        <div className="mt-6 grid gap-6 sm:grid-cols-2">
          <div className="rounded-3xl border border-husk/10 bg-rice-50 p-6">
            <h2 className="font-display text-lg text-husk">Delivering to</h2>
            <address className="mt-3 text-sm not-italic leading-relaxed text-husk-soft">
              <span className="block font-medium text-husk">{order.customerName}</span>
              {order.addressLine}
              <br />
              {order.city}
              {order.district ? `, ${order.district}` : ""}
              <br />
              {order.phone}
              {order.notes ? <><br /><span className="text-husk-soft">“{order.notes}”</span></> : null}
            </address>
          </div>
          <div className="rounded-3xl border border-husk/10 bg-rice-50 p-6">
            <h2 className="font-display text-lg text-husk">What happens next</h2>
            <ol className="mt-3 space-y-3">
              {steps.map((s, i) => (
                <li key={s.title} className="flex gap-3">
                  <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-paddy-800 text-xs font-bold text-rice-50">
                    {i + 1}
                  </span>
                  <span>
                    <span className="block text-sm font-medium text-husk">{s.title}</span>
                    <span className="block text-xs text-husk-soft">{s.body}</span>
                  </span>
                </li>
              ))}
            </ol>
          </div>
        </div>

        {/* actions */}
        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <Link
            href="/shop"
            className="rounded-full bg-paddy-800 px-7 py-3.5 font-medium text-rice-50 transition-colors hover:bg-paddy-900"
          >
            Continue shopping
          </Link>
          {settings.contactWhatsapp && (
          <a
            href={`https://wa.me/${settings.contactWhatsapp}?text=${encodeURIComponent(`Hi, I just placed order ${order.orderNo}`)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-full border border-husk/20 px-7 py-3.5 font-medium text-husk transition-colors hover:border-paddy-700"
          >
            Question? Message us
          </a>
          )}
        </div>
      </div>
    </div>
  );
}
