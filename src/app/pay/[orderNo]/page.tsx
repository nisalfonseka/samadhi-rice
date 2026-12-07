import { notFound, redirect } from "next/navigation";
import type { Metadata } from "next";
import { getOrderByNo } from "@/lib/services/order.service";
import { buildCheckoutForm, payhereConfig } from "@/lib/payhere";
import { formatLKR } from "@/lib/pricing";
import AutoSubmitForm from "./AutoSubmitForm";
import { reconcileCardPayment } from "@/lib/services/payment.service";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Secure payment",
  robots: { index: false },
};

/**
 * Hand-off to PayHere. Our page only carries the signed order details; the
 * customer types their card on PayHere's own page. Used for the first attempt
 * straight from checkout and for "Try again" after a failed payment.
 */
export default async function PayPage({ params }: { params: Promise<{ orderNo: string }> }) {
  const { orderNo } = await params;
  const order = await getOrderByNo(orderNo).catch(() => null);
  if (!order) notFound();

  const done =
    order.paymentMethod !== "PAYHERE" ||
    order.paymentStatus === "PAID" ||
    order.status === "CANCELLED";
  if (done) redirect(`/order/${order.orderNo}`);
  // already paid on PayHere but we haven't heard yet: don't let them pay twice
  if (await reconcileCardPayment(order)) redirect(`/order/${order.orderNo}`);

  const cfg = payhereConfig();
  if (!cfg.configured) {
    // keys missing, or sandbox keys on the live site (blocked on purpose)
    return (
      <Shell>
        <h1 className="text-2xl text-husk">Card payments are not set up yet</h1>
        <p className="mt-2 text-husk-soft">
          Your order {order.orderNo} is saved. Please call us to complete it, or choose cash on delivery.
        </p>
      </Shell>
    );
  }

  const form = buildCheckoutForm(order);

  return (
    <Shell>
      <p className="text-xs font-medium uppercase tracking-[0.18em] text-husk-soft">
        Order {order.orderNo}
      </p>
      <h1 className="mt-2 text-2xl text-husk">Taking you to secure payment…</h1>
      <p className="mt-2 text-husk-soft">
        You&apos;ll pay <span className="font-medium text-husk">{formatLKR(order.total)}</span> on
        PayHere&apos;s secure page. Card details are never shared with us.
      </p>
      {form.sandbox && (
        <p className="mt-4 rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-900">
          Test mode (PayHere sandbox): no real money is charged.
        </p>
      )}
      <AutoSubmitForm action={form.action} fields={form.fields} />
    </Shell>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div className="bg-paper grid min-h-screen place-items-center px-5 pb-16 pt-32">
      <div className="w-full max-w-md rounded-3xl border border-husk/10 bg-white p-7 text-center">{children}</div>
    </div>
  );
}
