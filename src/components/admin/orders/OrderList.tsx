"use client";

import { useCallback, useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { bulkConfirmOrders, setOrderStatus } from "@/app/admin/actions";
import { formatLKR } from "@/lib/pricing";
import { ago, fmtDate, fmtTime, isColomboToday } from "@/lib/time";
import { NEXT_STEP, isAwaitingCard, paymentState, type OrderStatusKey } from "@/lib/order-meta";
import type { BoardOrder } from "@/lib/services/admin.service";
import { cn } from "@/lib/utils";
import OrderDrawer from "./OrderDrawer";
import { StatusChip } from "./bits";

export default function OrderList({
  orders,
  empty = "No orders here.",
  compact = false,
  selectable = true,
}: {
  orders: BoardOrder[];
  empty?: string;
  /** dashboard tile: fewer columns, no bulk bar */
  compact?: boolean;
  selectable?: boolean;
}) {
  const router = useRouter();
  const [openId, setOpenId] = useState<string | null>(null);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [pending, start] = useTransition();
  const [busyId, setBusyId] = useState<string | null>(null);

  // the drawer always shows the freshest copy after router.refresh()
  const openOrder = useMemo(() => orders.find((o) => o.id === openId) ?? null, [orders, openId]);
  const close = useCallback(() => setOpenId(null), []);

  const canSelect = selectable && !compact;
  const ids = orders.map((o) => o.id);
  const chosen = ids.filter((id) => selected.has(id));
  const allOn = chosen.length > 0 && chosen.length === ids.length;
  const pendingChosen = orders.filter((o) => selected.has(o.id) && o.status === "PENDING");

  const toggle = (id: string) =>
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const print = (type: "receipt" | "invoice") =>
    window.open(`/api/admin/orders/print?type=${type}&ids=${chosen.join(",")}`, "_blank", "noopener");

  const advance = (o: BoardOrder) => {
    const next = NEXT_STEP[o.status as OrderStatusKey];
    if (!next) return;
    setBusyId(o.id);
    start(async () => {
      await setOrderStatus(o.id, next.to);
      router.refresh();
      setBusyId(null);
    });
  };

  if (orders.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-husk/15 px-6 py-12 text-center text-sm text-husk-soft">
        {empty}
      </div>
    );
  }

  return (
    <>
      {canSelect && (
        <div className="mb-3 flex min-h-10 flex-wrap items-center gap-2">
          <label className="flex items-center gap-2 pl-1 text-sm text-husk-soft">
            <input
              type="checkbox"
              checked={allOn}
              onChange={() => setSelected(allOn ? new Set() : new Set(ids))}
              className="h-4 w-4 accent-paddy-800"
            />
            {chosen.length > 0 ? `${chosen.length} selected` : "Select all"}
          </label>
          {chosen.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 sm:ml-auto">
              <button
                disabled={pending || pendingChosen.length === 0}
                onClick={() =>
                  start(async () => {
                    await bulkConfirmOrders(pendingChosen.map((o) => o.id));
                    setSelected(new Set());
                    router.refresh();
                  })
                }
                className="rounded-full bg-paddy-900 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-paddy-950 disabled:opacity-40"
              >
                Confirm {pendingChosen.length > 0 ? pendingChosen.length : ""} new
              </button>
              <button
                onClick={() => print("receipt")}
                className="rounded-full border border-husk/15 bg-white px-4 py-2 text-sm font-medium text-husk hover:border-paddy-900"
              >
                Print receipts
              </button>
              <button
                onClick={() => print("invoice")}
                className="rounded-full border border-husk/15 bg-white px-4 py-2 text-sm font-medium text-husk hover:border-paddy-900"
              >
                Print invoices
              </button>
              <button
                onClick={() => setSelected(new Set())}
                className="px-2 py-2 text-sm text-husk-soft hover:text-husk"
              >
                Clear
              </button>
            </div>
          )}
        </div>
      )}

      <ul className="divide-y divide-husk/10 overflow-hidden rounded-2xl border border-husk/10 bg-white">
        {orders.map((o) => {
          const pay = paymentState(o);
          const awaitingCard = isAwaitingCard(o);
          // never move an unpaid card order forward from the list
          const next = awaitingCard ? undefined : NEXT_STEP[o.status as OrderStatusKey];
          const units = o.items.reduce((s, it) => s + it.quantity, 0);
          return (
            <li
              key={o.id}
              onClick={() => setOpenId(o.id)}
              className={cn(
                "group grid cursor-pointer items-center gap-x-4 gap-y-1 px-4 py-3.5 transition-colors hover:bg-rice-50",
                compact
                  ? "grid-cols-[1fr_auto]"
                  : canSelect
                    ? "grid-cols-[auto_1fr] md:grid-cols-[auto_minmax(0,1.6fr)_minmax(0,1fr)_7rem_7.5rem_auto]"
                    : "grid-cols-1 md:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)_7rem_7.5rem_auto]",
                selected.has(o.id) && "bg-rice-50",
              )}
            >
              {canSelect && (
                <input
                  type="checkbox"
                  aria-label={`Select ${o.orderNo}`}
                  checked={selected.has(o.id)}
                  onClick={(e) => e.stopPropagation()}
                  onChange={() => toggle(o.id)}
                  className="row-span-2 h-4 w-4 accent-paddy-800 md:row-span-1"
                />
              )}

              {/* who + what */}
              <div className="min-w-0">
                <p className="flex items-center gap-2">
                  <span className="truncate font-medium text-husk">{o.customerName}</span>
                  <span className="hidden whitespace-nowrap text-xs text-husk-soft sm:inline">{o.orderNo}</span>
                </p>
                <p className="truncate text-sm text-husk-soft">
                  {units} {units === 1 ? "pack" : "packs"} · {o.items.map((it) => `${it.name} ${it.weightKg}kg×${it.quantity}`).join(", ")}
                </p>
              </div>

              {!compact && (
                <div className="hidden min-w-0 text-sm md:block">
                  <p className="truncate text-husk">{o.city}</p>
                  <p className="text-husk-soft">
                    {isColomboToday(o.createdAt) ? fmtTime(o.createdAt) : fmtDate(o.createdAt)} · {ago(o.createdAt)}
                  </p>
                </div>
              )}

              {!compact && (
                <div className="hidden text-sm md:block">
                  <p className="font-medium tabular-nums text-husk">{formatLKR(o.total)}</p>
                  <p
                    className={cn(
                      "text-xs",
                      pay.kind === "PAID" ? "text-paddy-700" : awaitingCard ? "font-medium text-amber-800" : "text-husk-soft",
                    )}
                  >
                    {pay.kind === "PAID"
                      ? o.paymentMethod === "PAYHERE" ? "Paid by card" : "Paid"
                      : awaitingCard
                        ? o.paymentStatus === "FAILED" ? "Card · failed" : "Card · not paid"
                        : pay.kind === "COD" ? "COD" : `Due ${formatLKR(pay.due)}`}
                  </p>
                </div>
              )}

              <div className={cn(compact ? "text-right" : "hidden md:block")}>
                <StatusChip status={o.status} />
                {compact && (
                  <p className="mt-1 text-xs tabular-nums text-husk-soft">{formatLKR(o.total)} · {ago(o.createdAt)}</p>
                )}
              </div>

              {!compact && (
                <div className={cn("flex items-center justify-between gap-2 md:justify-end", canSelect && "col-start-2 md:col-start-auto")}>
                  <span className="flex items-center gap-2 md:hidden">
                    <StatusChip status={o.status} />
                    <span className="text-sm tabular-nums text-husk">{formatLKR(o.total)}</span>
                  </span>
                  {next ? (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        advance(o);
                      }}
                      disabled={pending}
                      className="whitespace-nowrap rounded-full border border-husk/15 bg-white px-3 py-1.5 text-xs font-medium text-husk transition-colors hover:border-paddy-900 hover:bg-paddy-900 hover:text-white disabled:opacity-40"
                    >
                      {busyId === o.id ? "Saving…" : next.label}
                    </button>
                  ) : (
                    <span className="text-xs text-husk-soft">View</span>
                  )}
                </div>
              )}
            </li>
          );
        })}
      </ul>

      <OrderDrawer order={openOrder} onClose={close} />
    </>
  );
}
