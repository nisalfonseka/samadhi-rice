import Link from "next/link";
import { getDashboardStats, getOrderBoard, LOW_STOCK_KG } from "@/lib/services/admin.service";
import { formatLKR } from "@/lib/pricing";
import { paymentState } from "@/lib/order-meta";
import OrderList from "@/components/admin/orders/OrderList";
import { cn } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function AdminOverviewPage() {
  const [board, stats] = await Promise.all([getOrderBoard(), getDashboardStats()]);
  const { counts } = board;
  const toPack = counts.CONFIRMED + counts.PROCESSING;
  const todayLive = board.today.filter((o) => o.status !== "CANCELLED");
  const codToCollect = board.open
    .map((o) => paymentState(o))
    .reduce((s, p) => s + p.due, 0);

  const greeting = new Date().toLocaleDateString("en-LK", {
    weekday: "long",
    day: "numeric",
    month: "long",
    timeZone: "Asia/Colombo",
  });

  return (
    <div>
      <header className="mb-6">
        <p className="text-sm text-husk-soft">{greeting}</p>
        <h1 className="mt-1 text-3xl font-semibold tracking-tight text-husk">
          {counts.PENDING > 0
            ? `${counts.PENDING} new ${counts.PENDING === 1 ? "order needs" : "orders need"} confirming`
            : toPack > 0
              ? `${toPack} ${toPack === 1 ? "order" : "orders"} to pack and ship`
              : "All caught up"}
        </h1>
      </header>

      {/* bento */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
        <Tile
          href="/admin/orders?stage=PENDING"
          label="New — confirm"
          value={counts.PENDING}
          tone={counts.PENDING > 0 ? "alert" : "plain"}
          note={counts.PENDING > 0 ? "Waiting for you" : "None waiting"}
        />
        <Tile
          href="/admin/orders"
          label="To pack & ship"
          value={toPack}
          note={`${counts.CONFIRMED} confirmed · ${counts.PROCESSING} packing`}
        />
        <Tile
          href="/admin/orders?view=today"
          label="Today's orders"
          value={todayLive.length}
          note={formatLKR(board.todayRevenue)}
        />
        <Tile
          label="Cash to collect"
          value={formatLKR(codToCollect)}
          note="On open orders"
          small
        />

        {/* action queue — the big tile */}
        <section className="col-span-2 rounded-3xl border border-husk/10 bg-white p-5 lg:col-span-4">
          <div className="mb-4 flex items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold tracking-tight text-husk">To process</h2>
              <p className="text-sm text-husk-soft">Oldest first. Click to open, or use the step button.</p>
            </div>
            <Link href="/admin/orders" className="text-sm font-medium text-husk underline-offset-2 hover:underline">
              All open →
            </Link>
          </div>
          <OrderList
            orders={board.open.slice(0, 8)}
            selectable={false}
            empty="Nothing to process right now."
          />
          {board.open.length > 8 && (
            <p className="mt-3 text-sm text-husk-soft">
              +{board.open.length - 8} more on the{" "}
              <Link href="/admin/orders" className="font-medium text-husk underline">Orders</Link> page
            </p>
          )}
        </section>

        {/* today */}
        <section className="col-span-2 rounded-3xl border border-husk/10 bg-white p-5">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-lg font-semibold tracking-tight text-husk">Today</h2>
            <Link href="/admin/orders?view=today" className="text-sm font-medium text-husk underline-offset-2 hover:underline">
              View →
            </Link>
          </div>
          <OrderList compact orders={board.today.slice(0, 7)} empty="No orders yet today." />
        </section>

        {/* low stock */}
        <section className="col-span-2 rounded-3xl border border-husk/10 bg-white p-5">
          <h2 className="text-lg font-semibold tracking-tight text-husk">Low stock</h2>
          <p className="mb-3 text-sm text-husk-soft">Below {LOW_STOCK_KG}kg on hand</p>
          {stats.lowStock.length === 0 ? (
            <p className="text-sm text-husk-soft">Everything is well stocked.</p>
          ) : (
            <ul className="divide-y divide-husk/10">
              {stats.lowStock.map((p) => (
                <li key={p.id} className="flex items-center justify-between gap-3 py-2 text-sm">
                  <Link href={`/admin/products/${p.id}/edit`} className="truncate text-husk hover:underline">
                    {p.name}
                  </Link>
                  <span className={cn("tabular-nums", p.stockKg <= 0 ? "font-semibold text-red-700" : "text-husk-soft")}>
                    {p.stockKg <= 0 ? "Out" : `${p.stockKg}kg`}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* totals */}
        <section className="col-span-2 grid grid-cols-2 gap-4 rounded-3xl border border-husk/10 bg-white p-5 lg:col-span-4 lg:grid-cols-4">
          <Stat label="Shipped, on the way" value={String(counts.SHIPPED)} />
          <Stat label="Delivered (all time)" value={String(counts.DELIVERED)} />
          <Stat label="All-time revenue" value={formatLKR(stats.totalRevenue)} />
          <Stat label="All-time orders" value={String(stats.totalOrders)} />
        </section>
      </div>
    </div>
  );
}

function Tile({
  href,
  label,
  value,
  note,
  tone = "plain",
  small,
}: {
  href?: string;
  label: string;
  value: number | string;
  note?: string;
  tone?: "plain" | "alert";
  small?: boolean;
}) {
  const body = (
    <>
      <p className={cn("text-sm", tone === "alert" ? "text-amber-900" : "text-husk-soft")}>{label}</p>
      <p
        className={cn(
          "mt-2 font-semibold tracking-tight tabular-nums",
          small ? "text-2xl" : "text-4xl",
          tone === "alert" ? "text-amber-950" : "text-husk",
        )}
      >
        {value}
      </p>
      {note && (
        <p className={cn("mt-1 text-xs", tone === "alert" ? "text-amber-800" : "text-husk-soft")}>{note}</p>
      )}
    </>
  );
  const cls = cn(
    "block rounded-3xl border p-5 transition-[transform,border-color] duration-200",
    tone === "alert" ? "border-amber-300 bg-amber-50" : "border-husk/10 bg-white",
    href && "hover:-translate-y-0.5 hover:border-husk/30",
  );
  return href ? (
    <Link href={href} className={cls}>{body}</Link>
  ) : (
    <div className={cls}>{body}</div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-xs text-husk-soft">{label}</p>
      <p className="mt-1 text-lg font-semibold tabular-nums text-husk">{value}</p>
    </div>
  );
}
