import Link from "next/link";
import {
  getAdminOrders,
  getOrderBoard,
  ORDER_STATUSES,
  type OrderStatusValue,
} from "@/lib/services/admin.service";
import { formatLKR } from "@/lib/pricing";
import { colomboDateEnd, colomboDateStart } from "@/lib/time";
import { STATUS_META, type OrderStatusKey } from "@/lib/order-meta";
import OrderList from "@/components/admin/orders/OrderList";
import { cn } from "@/lib/utils";

export const dynamic = "force-dynamic";

type SP = {
  view?: string;
  stage?: string;
  status?: string;
  q?: string;
  payment?: string;
  from?: string;
  to?: string;
};

const STAGES: OrderStatusKey[] = ["PENDING", "CONFIRMED", "PROCESSING"];

export default async function AdminOrdersPage({
  searchParams,
}: {
  searchParams: Promise<SP>;
}) {
  const sp = await searchParams;
  const view = sp.view === "today" || sp.view === "all" ? sp.view : "todo";
  const board = await getOrderBoard();
  const openCount = board.counts.PENDING + board.counts.CONFIRMED + board.counts.PROCESSING;
  const todayLive = board.today.filter((o) => o.status !== "CANCELLED");

  const tabs = [
    { key: "todo", label: "To process", count: openCount },
    { key: "today", label: "Today", count: board.today.length },
    { key: "all", label: "All orders", count: null },
  ] as const;

  return (
    <div>
      <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight text-husk">Orders</h1>
          <p className="mt-1 text-sm text-husk-soft">
            {openCount === 0
              ? "All caught up — nothing waiting."
              : `${board.counts.PENDING} new to confirm · ${board.counts.CONFIRMED + board.counts.PROCESSING} to pack and ship`}
          </p>
        </div>
        <p className="text-sm text-husk-soft">
          Today: <span className="font-medium text-husk">{todayLive.length} orders</span> ·{" "}
          <span className="font-medium tabular-nums text-husk">{formatLKR(board.todayRevenue)}</span>
        </p>
      </header>

      <nav className="mb-6 flex gap-1 border-b border-husk/10" aria-label="Order views">
        {tabs.map((t) => (
          <Link
            key={t.key}
            href={t.key === "todo" ? "/admin/orders" : `/admin/orders?view=${t.key}`}
            className={cn(
              "-mb-px flex items-center gap-2 border-b-2 px-3 py-2.5 text-sm font-medium transition-colors",
              view === t.key
                ? "border-paddy-900 text-husk"
                : "border-transparent text-husk-soft hover:text-husk",
            )}
          >
            {t.label}
            {t.count !== null && (
              <span
                className={cn(
                  "rounded-full px-2 py-0.5 text-xs tabular-nums",
                  view === t.key ? "bg-paddy-900 text-white" : "bg-husk/5 text-husk-soft",
                )}
              >
                {t.count}
              </span>
            )}
          </Link>
        ))}
      </nav>

      {view === "todo" && <TodoView board={board} stage={sp.stage} />}
      {view === "today" && (
        <OrderList orders={board.today} empty="No orders have come in today yet." />
      )}
      {view === "all" && <AllView sp={sp} />}
    </div>
  );
}

function TodoView({
  board,
  stage,
}: {
  board: Awaited<ReturnType<typeof getOrderBoard>>;
  stage?: string;
}) {
  const active = STAGES.includes(stage as OrderStatusKey) ? (stage as OrderStatusKey) : null;
  const list = active ? board.open.filter((o) => o.status === active) : board.open;
  return (
    <>
      <div className="mb-4 flex flex-wrap gap-2">
        <StageLink href="/admin/orders" on={!active} label="Everything open" count={board.open.length} />
        {STAGES.map((st) => (
          <StageLink
            key={st}
            href={`/admin/orders?stage=${st}`}
            on={active === st}
            label={STATUS_META[st].label}
            count={board.counts[st]}
            dot={STATUS_META[st].dot}
          />
        ))}
      </div>
      <p className="mb-3 text-sm text-husk-soft">Oldest first, so nothing waits. Click an order to open it.</p>
      <OrderList orders={list} empty="Nothing to process. New orders will show up here." />
    </>
  );
}

function StageLink({
  href,
  on,
  label,
  count,
  dot,
}: {
  href: string;
  on: boolean;
  label: string;
  count: number;
  dot?: string;
}) {
  return (
    <Link
      href={href}
      className={cn(
        "inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-sm transition-colors",
        on ? "border-paddy-900 bg-paddy-900 text-white" : "border-husk/15 bg-white text-husk hover:border-paddy-900",
      )}
    >
      {dot && <span className={cn("h-2 w-2 rounded-full", dot)} aria-hidden />}
      {label}
      <span className={cn("tabular-nums", on ? "text-white/70" : "text-husk-soft")}>{count}</span>
    </Link>
  );
}

async function AllView({ sp }: { sp: SP }) {
  const status = ORDER_STATUSES.includes(sp.status as OrderStatusValue)
    ? (sp.status as OrderStatusValue)
    : undefined;
  const payment = sp.payment === "COD" || sp.payment === "PAYHERE" ? sp.payment : undefined;
  const orders = await getAdminOrders({
    status,
    payment,
    q: sp.q?.trim() || undefined,
    from: sp.from ? colomboDateStart(sp.from) : undefined,
    to: sp.to ? colomboDateEnd(sp.to) : undefined,
  });

  const qs = new URLSearchParams(
    Object.entries({ status: sp.status, q: sp.q, payment: sp.payment, from: sp.from, to: sp.to }).filter(
      ([, v]) => v,
    ) as [string, string][],
  ).toString();

  return (
    <>
      <form
        method="get"
        action="/admin/orders"
        className="mb-4 grid gap-3 rounded-2xl border border-husk/10 bg-white p-4 sm:grid-cols-2 lg:grid-cols-[2fr_1fr_1fr_1fr_1fr_auto] lg:items-end"
      >
        <input type="hidden" name="view" value="all" />
        <Field label="Search">
          <input name="q" defaultValue={sp.q ?? ""} placeholder="Order no, name, phone…" className="ctrl !py-2" />
        </Field>
        <Field label="Status">
          <select name="status" defaultValue={status ?? ""} className="ctrl !py-2">
            <option value="">Any</option>
            {ORDER_STATUSES.map((s) => (
              <option key={s} value={s}>{STATUS_META[s].label}</option>
            ))}
          </select>
        </Field>
        <Field label="Payment">
          <select name="payment" defaultValue={payment ?? ""} className="ctrl !py-2">
            <option value="">Any</option>
            <option value="COD">Cash on delivery</option>
            <option value="PAYHERE">Card / online</option>
          </select>
        </Field>
        <Field label="From">
          <input type="date" name="from" defaultValue={sp.from ?? ""} className="ctrl !py-2" />
        </Field>
        <Field label="To">
          <input type="date" name="to" defaultValue={sp.to ?? ""} className="ctrl !py-2" />
        </Field>
        <button className="rounded-full bg-paddy-900 px-5 py-2.5 text-sm font-medium text-white hover:bg-paddy-950">
          Filter
        </button>
      </form>
      <div className="mb-3 flex items-center justify-between gap-3 text-sm text-husk-soft">
        <span>{orders.length} orders{orders.length === 200 ? " (latest 200)" : ""}</span>
        <a
          href={`/api/admin/orders/export${qs ? `?${qs}` : ""}`}
          className="font-medium text-husk underline-offset-2 hover:underline"
        >
          Export CSV
        </a>
      </div>
      <OrderList orders={orders} empty="No orders match these filters." />
    </>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs font-medium text-husk-soft">{label}</span>
      {children}
    </label>
  );
}
