/*
  Order status + payment rules shared by the admin board, the invoice, the
  parcel receipt and the storefront. Pure — safe on client and server.
*/

export type OrderStatusKey =
  | "PENDING"
  | "CONFIRMED"
  | "PROCESSING"
  | "SHIPPED"
  | "DELIVERED"
  | "CANCELLED";

export const STATUS_META: Record<
  OrderStatusKey,
  { label: string; hint: string; dot: string; chip: string }
> = {
  PENDING: {
    label: "New",
    hint: "Waiting for you to confirm",
    dot: "bg-amber-500",
    chip: "bg-amber-50 text-amber-800 ring-amber-200",
  },
  CONFIRMED: {
    label: "Confirmed",
    hint: "Confirmed — pack it next",
    dot: "bg-sky-500",
    chip: "bg-sky-50 text-sky-800 ring-sky-200",
  },
  PROCESSING: {
    label: "Packing",
    hint: "Being packed — hand to courier",
    dot: "bg-orange-500",
    chip: "bg-orange-50 text-orange-800 ring-orange-200",
  },
  SHIPPED: {
    label: "Shipped",
    hint: "With the courier",
    dot: "bg-paddy-500",
    chip: "bg-paddy-50 text-paddy-800 ring-paddy-200",
  },
  DELIVERED: {
    label: "Delivered",
    hint: "Completed",
    dot: "bg-neutral-400",
    chip: "bg-neutral-100 text-neutral-700 ring-neutral-200",
  },
  CANCELLED: {
    label: "Cancelled",
    hint: "Cancelled",
    dot: "bg-red-500",
    chip: "bg-red-50 text-red-700 ring-red-200",
  },
};

/** Statuses that still need work from the shop. */
export const OPEN_STATUSES: OrderStatusKey[] = ["PENDING", "CONFIRMED", "PROCESSING"];

/** The single "next step" button shown for an order. */
export const NEXT_STEP: Partial<Record<OrderStatusKey, { to: OrderStatusKey; label: string }>> = {
  PENDING: { to: "CONFIRMED", label: "Confirm order" },
  CONFIRMED: { to: "PROCESSING", label: "Start packing" },
  PROCESSING: { to: "SHIPPED", label: "Mark as shipped" },
  SHIPPED: { to: "DELIVERED", label: "Mark as delivered" },
};

type PayInput = {
  paymentMethod: string;
  paymentStatus: string;
  total: number;
  amountPaid?: number | null;
};

export type PaymentState = {
  kind: "COD" | "BALANCE" | "PAID";
  /** cash the courier must collect */
  due: number;
  paid: number;
  /** short, loud label for the parcel receipt */
  label: string;
  /** one calm line for screens */
  detail: string;
};

/** Works out what the courier must collect for an order. */
export function paymentState(o: PayInput): PaymentState {
  const paidFlag = o.paymentStatus === "PAID";
  const paid = paidFlag ? o.total : Math.min(o.total, Math.max(0, o.amountPaid ?? 0));
  const due = Math.max(0, o.total - paid);

  if (due === 0) {
    return { kind: "PAID", due: 0, paid, label: "PAID", detail: "Fully paid — nothing to collect" };
  }
  if (paid > 0) {
    return {
      kind: "BALANCE",
      due,
      paid,
      label: "BALANCE DUE",
      detail: "Part paid — collect the balance on delivery",
    };
  }
  if (o.paymentMethod === "COD") {
    return { kind: "COD", due, paid: 0, label: "CASH ON DELIVERY", detail: "Collect cash on delivery" };
  }
  // card order whose payment has not cleared yet
  return {
    kind: "BALANCE",
    due,
    paid: 0,
    label: "PAYMENT PENDING",
    detail: "Card payment not received yet",
  };
}

/** Card order whose payment hasn't cleared — not ready to pack yet. */
export const isAwaitingCard = (o: { paymentMethod: string; paymentStatus: string }) =>
  o.paymentMethod === "PAYHERE" && o.paymentStatus !== "PAID";

export const paymentMethodLabel = (m: string) =>
  m === "PAYHERE" ? "Card / online" : "Cash on delivery";
