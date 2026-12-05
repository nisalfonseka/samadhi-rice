import { STATUS_META, type OrderStatusKey } from "@/lib/order-meta";
import { cn } from "@/lib/utils";

export function StatusChip({ status, className }: { status: string; className?: string }) {
  const m = STATUS_META[status as OrderStatusKey] ?? STATUS_META.PENDING;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset",
        m.chip,
        className,
      )}
    >
      <span className={cn("h-1.5 w-1.5 rounded-full", m.dot)} aria-hidden />
      {m.label}
    </span>
  );
}

const DOC_ICON = (
  <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z" />
    <path d="M14 3v5h5M9 13h6M9 17h4" />
  </svg>
);

const BOX_ICON = (
  <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <path d="M3 7.5 12 3l9 4.5v9L12 21l-9-4.5z" />
    <path d="M3 7.5 12 12l9-4.5M12 12v9" />
  </svg>
);

/** Invoice (A4) + parcel Receipt (A5) buttons for one order. */
export function PrintLinks({ id, size = "sm" }: { id: string; size?: "sm" | "md" }) {
  const cls =
    size === "md"
      ? "inline-flex items-center gap-2 rounded-full border border-husk/15 bg-white px-4 py-2 text-sm font-medium text-husk transition-colors hover:border-paddy-900"
      : "inline-flex items-center gap-1.5 rounded-full border border-husk/15 bg-white px-3 py-1.5 text-xs font-medium text-husk transition-colors hover:border-paddy-900";
  return (
    <>
      <a
        href={`/api/admin/orders/${id}/invoice`}
        target="_blank"
        rel="noopener noreferrer"
        onClick={(e) => e.stopPropagation()}
        className={cls}
      >
        {DOC_ICON} Invoice
      </a>
      <a
        href={`/api/admin/orders/${id}/receipt`}
        target="_blank"
        rel="noopener noreferrer"
        onClick={(e) => e.stopPropagation()}
        className={cls}
      >
        {BOX_ICON} Receipt
      </a>
    </>
  );
}
