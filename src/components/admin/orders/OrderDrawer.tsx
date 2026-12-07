"use client";

import { useEffect, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { checkCardPayment, recordOrderPayment, setOrderStatus, setOrderTracking } from "@/app/admin/actions";
import { formatLKR } from "@/lib/pricing";
import { fmtDateTime, ago } from "@/lib/time";
import {
  NEXT_STEP,
  isAwaitingCard,
  STATUS_META,
  paymentMethodLabel,
  paymentState,
  type OrderStatusKey,
} from "@/lib/order-meta";
import type { BoardOrder } from "@/lib/services/admin.service";
import { cn } from "@/lib/utils";
import { StatusChip, PrintLinks } from "./bits";

const ALL_STATUSES: OrderStatusKey[] = [
  "PENDING",
  "CONFIRMED",
  "PROCESSING",
  "SHIPPED",
  "DELIVERED",
  "CANCELLED",
];

export default function OrderDrawer({
  order,
  onClose,
}: {
  order: BoardOrder | null;
  onClose: () => void;
}) {
  const open = Boolean(order);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [open, onClose]);

  return (
    <div
      className={cn("fixed inset-0 z-[60]", open ? "pointer-events-auto" : "pointer-events-none")}
      aria-hidden={!open}
    >
      <div
        onClick={onClose}
        className={cn(
          "absolute inset-0 bg-husk/40 transition-opacity duration-200",
          open ? "opacity-100" : "opacity-0",
        )}
      />
      <aside
        role="dialog"
        aria-modal="true"
        aria-label={order ? `Order ${order.orderNo}` : "Order"}
        className={cn(
          "absolute inset-y-0 right-0 flex w-full max-w-xl flex-col bg-white transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]",
          open ? "translate-x-0 shadow-2xl" : "translate-x-full",
        )}
      >
        {order && <DrawerBody key={order.id} order={order} onClose={onClose} />}
      </aside>
    </div>
  );
}

function DrawerBody({ order: o, onClose }: { order: BoardOrder; onClose: () => void }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const status = o.status as OrderStatusKey;
  // an unpaid card order isn't ready to confirm — wait for PayHere
  const next = isAwaitingCard(o) ? undefined : NEXT_STEP[status];
  const pay = paymentState(o);
  const kg = o.items.reduce((s, it) => s + it.weightKg * it.quantity, 0);

  const run = (fn: () => Promise<unknown>) =>
    start(async () => {
      await fn();
      router.refresh();
    });

  return (
    <>
      {/* header */}
      <header className="flex items-start justify-between gap-4 border-b border-husk/10 px-6 py-5">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-xl font-semibold tracking-tight text-husk">{o.orderNo}</h2>
            <StatusChip status={status} />
          </div>
          <p className="mt-1 text-sm text-husk-soft">
            {fmtDateTime(o.createdAt)} · {ago(o.createdAt)}
          </p>
        </div>
        <button
          onClick={onClose}
          aria-label="Close"
          className="grid h-9 w-9 shrink-0 place-items-center rounded-full text-husk-soft transition-colors hover:bg-husk/5 hover:text-husk"
        >
          <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><path d="M6 6l12 12M18 6 6 18" /></svg>
        </button>
      </header>

      <div className="flex-1 space-y-5 overflow-y-auto px-6 py-5" data-lenis-prevent>
        {/* next step */}
        <section className="rounded-2xl border border-husk/10 bg-rice-50 p-4">
          <p className="text-xs font-medium uppercase tracking-wider text-husk-soft">Next step</p>
          <p className="mt-1 text-sm text-husk">{STATUS_META[status].hint}</p>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            {next && (
              <button
                disabled={pending}
                onClick={() => run(() => setOrderStatus(o.id, next.to))}
                className="rounded-full bg-paddy-900 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-paddy-950 disabled:opacity-50"
              >
                {pending ? "Saving…" : next.label}
              </button>
            )}
            <label className="sr-only" htmlFor={`st-${o.id}`}>Change status</label>
            <select
              id={`st-${o.id}`}
              value={status}
              disabled={pending}
              onChange={(e) => run(() => setOrderStatus(o.id, e.target.value))}
              className="rounded-full border border-husk/15 bg-white px-3 py-2 text-sm text-husk outline-none focus:border-paddy-900"
            >
              {ALL_STATUSES.map((st) => (
                <option key={st} value={st}>{STATUS_META[st].label}</option>
              ))}
            </select>
            {status !== "CANCELLED" && status !== "DELIVERED" && (
              <button
                disabled={pending}
                onClick={() => {
                  if (confirm(`Cancel order ${o.orderNo}? The customer will be notified.`))
                    run(() => setOrderStatus(o.id, "CANCELLED"));
                }}
                className="rounded-full px-3 py-2 text-sm font-medium text-red-700 transition-colors hover:bg-red-50"
              >
                Cancel order
              </button>
            )}
          </div>
        </section>

        {/* print */}
        <section className="flex flex-wrap items-center gap-2">
          <PrintLinks id={o.id} size="md" />
        </section>

        {/* customer + address */}
        <section className="grid gap-4 sm:grid-cols-2">
          <Card title="Customer">
            <p className="font-medium text-husk">{o.customerName}</p>
            <a href={`tel:${o.phone}`} className="block text-sm text-husk underline-offset-2 hover:underline">{o.phone}</a>
            {o.email && <p className="truncate text-sm text-husk-soft">{o.email}</p>}
          </Card>
          <Card title="Deliver to">
            <address className="text-sm not-italic leading-relaxed text-husk">
              {o.addressLine}
              <br />
              {o.city}
              {o.district ? `, ${o.district}` : ""}
            </address>
          </Card>
        </section>

        {o.notes && (
          <p className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
            <span className="font-medium">Customer note: </span>
            {o.notes}
          </p>
        )}

        {/* items */}
        <Card title={`Items · ${kg}kg total`}>
          <ul className="divide-y divide-husk/10">
            {o.items.map((it) => (
              <li key={it.id} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                <span className="min-w-0">
                  <span className="block truncate font-medium text-husk">{it.name}</span>
                  <span className="text-husk-soft">
                    {it.weightKg}kg pack × {it.quantity} · {formatLKR(it.unitPrice)} each
                  </span>
                </span>
                <span className="shrink-0 font-medium tabular-nums text-husk">
                  {formatLKR(it.unitPrice * it.quantity)}
                </span>
              </li>
            ))}
          </ul>
          <dl className="mt-2 space-y-1 border-t border-husk/10 pt-3 text-sm tabular-nums">
            <Row k="Subtotal" v={formatLKR(o.subtotal)} />
            {o.discount > 0 && <Row k="Card payment discount (5%)" v={`− ${formatLKR(o.discount)}`} />}
            <Row k="Delivery" v={o.deliveryFee === 0 ? "Free" : formatLKR(o.deliveryFee)} />
            <div className="flex justify-between pt-1 text-base font-semibold text-husk">
              <dt>Total</dt>
              <dd>{formatLKR(o.total)}</dd>
            </div>
          </dl>
        </Card>

        {/* payment */}
        <PaymentCard order={o} pay={pay} pending={pending} run={run} />

        {/* tracking */}
        <TrackingCard order={o} pending={pending} run={run} />

        <Link
          href={`/admin/orders/${o.id}`}
          className="inline-block text-sm font-medium text-husk-soft underline-offset-2 hover:text-husk hover:underline"
        >
          Open full page (SMS history) →
        </Link>
      </div>
    </>
  );
}

function PaymentCard({
  order: o,
  pay,
  pending,
  run,
}: {
  order: BoardOrder;
  pay: ReturnType<typeof paymentState>;
  pending: boolean;
  run: (fn: () => Promise<unknown>) => void;
}) {
  const [amount, setAmount] = useState(String(o.amountPaid || ""));
  const [check, setCheck] = useState<string | null>(null);
  return (
    <Card title="Payment">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <p className="text-sm text-husk">
          {paymentMethodLabel(o.paymentMethod)} · <span className="text-husk-soft">{pay.detail}</span>
        </p>
        <p className={cn("text-sm font-semibold tabular-nums", pay.due > 0 ? "text-husk" : "text-paddy-700")}>
          {pay.due > 0 ? `To collect ${formatLKR(pay.due)}` : "Paid"}
        </p>
      </div>
      {o.paymentMethod === "PAYHERE" && (
        <p className="mt-2 text-sm text-husk-soft">
          {o.paymentStatus === "PAID"
            ? `PayHere · ${o.paymentInfo ?? "card"}${o.paymentRef ? ` · ref ${o.paymentRef}` : ""}`
            : o.paymentStatus === "FAILED"
              ? `PayHere payment failed${o.paymentInfo ? ` (${o.paymentInfo})` : ""}. The customer can retry from their order page.`
              : "Waiting for the customer to finish paying on PayHere. Don't pack this yet."}
        </p>
      )}
      {o.paymentMethod === "PAYHERE" && o.paymentStatus !== "PAID" && (
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <button
            disabled={pending}
            onClick={() => run(async () => setCheck((await checkCardPayment(o.id)).message))}
            className="rounded-full border border-husk/15 px-4 py-2 text-sm font-medium text-husk transition-colors hover:border-paddy-900"
          >
            Check with PayHere
          </button>
          {check && <span className="text-xs text-husk-soft">{check}</span>}
        </div>
      )}
      <div className="mt-3 flex flex-wrap items-center gap-2">
        {pay.kind !== "PAID" ? (
          <button
            disabled={pending}
            onClick={() => run(() => recordOrderPayment(o.id, o.total))}
            className="rounded-full border border-husk/15 px-4 py-2 text-sm font-medium text-husk transition-colors hover:border-paddy-900"
          >
            Mark fully paid
          </button>
        ) : (
          <button
            disabled={pending}
            onClick={() => run(() => recordOrderPayment(o.id, 0))}
            className="rounded-full border border-husk/15 px-4 py-2 text-sm font-medium text-husk-soft transition-colors hover:border-paddy-900 hover:text-husk"
          >
            Mark unpaid
          </button>
        )}
        <form
          className="flex items-center gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            run(() => recordOrderPayment(o.id, Number(amount)));
          }}
        >
          <label className="sr-only" htmlFor={`paid-${o.id}`}>Amount already received</label>
          <input
            id={`paid-${o.id}`}
            inputMode="numeric"
            value={amount}
            onChange={(e) => setAmount(e.target.value.replace(/[^\d]/g, ""))}
            placeholder="Advance received"
            className="w-36 rounded-full border border-husk/15 px-3 py-2 text-sm outline-none focus:border-paddy-900"
          />
          <button
            disabled={pending}
            className="rounded-full px-3 py-2 text-sm font-medium text-husk-soft hover:text-husk"
          >
            Save
          </button>
        </form>
      </div>
    </Card>
  );
}

function TrackingCard({
  order: o,
  pending,
  run,
}: {
  order: BoardOrder;
  pending: boolean;
  run: (fn: () => Promise<unknown>) => void;
}) {
  const [value, setValue] = useState(o.tracking ?? "");
  return (
    <Card title="Courier tracking no.">
      <form
        className="flex items-center gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          run(() => setOrderTracking(o.id, value));
        }}
      >
        <input
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="Optional"
          className="min-w-0 flex-1 rounded-full border border-husk/15 px-3 py-2 text-sm outline-none focus:border-paddy-900"
        />
        <button
          disabled={pending || value === (o.tracking ?? "")}
          className="rounded-full border border-husk/15 px-4 py-2 text-sm font-medium text-husk transition-colors hover:border-paddy-900 disabled:opacity-40"
        >
          Save
        </button>
      </form>
    </Card>
  );
}

function Card({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-2xl border border-husk/10 p-4">
      <h3 className="mb-2 text-xs font-medium uppercase tracking-wider text-husk-soft">{title}</h3>
      {children}
    </section>
  );
}

function Row({ k, v }: { k: string; v: string }) {
  return (
    <div className="flex justify-between text-husk-soft">
      <dt>{k}</dt>
      <dd>{v}</dd>
    </div>
  );
}
