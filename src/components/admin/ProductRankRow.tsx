"use client";

import Link from "next/link";
import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { setProductRiceType } from "@/app/admin/actions";
import { RICE_TYPES } from "@/lib/rice-type";
import { cn } from "@/lib/utils";

type Product = {
  id: string;
  name: string;
  riceType: string | null;
  discountPercent: number;
  clicks: number;
  impressions: number;
  grainMid: string | null;
};

/** One product on the admin Homepage page: its rank, type and popularity numbers. */
export default function ProductRankRow({ product, rank }: { product: Product; rank: number }) {
  const router = useRouter();
  const [pending, start] = useTransition();

  return (
    <li
      className={cn(
        "grid grid-cols-[2rem_1fr_auto] items-center gap-x-3 gap-y-2 rounded-2xl border border-husk/10 bg-white p-3 sm:grid-cols-[2rem_1fr_9rem_5rem_5rem]",
        pending && "opacity-60",
      )}
    >
      <span className="text-center text-sm font-semibold tabular-nums text-husk-soft">{rank}</span>

      <div className="flex min-w-0 items-center gap-3">
        <span className="h-8 w-8 shrink-0 rounded-lg" style={{ background: product.grainMid ?? "#e3d2a6" }} />
        <div className="min-w-0">
          <Link href={`/admin/products/${product.id}/edit`} className="block truncate font-medium text-husk hover:underline">
            {product.name}
          </Link>
          {product.discountPercent > 0 && (
            <span className="text-xs text-husk-soft">On offer · {product.discountPercent}% off</span>
          )}
        </div>
      </div>

      <select
        aria-label={`Rice type for ${product.name}`}
        value={product.riceType ?? ""}
        disabled={pending}
        onChange={(e) =>
          start(async () => {
            await setProductRiceType(product.id, e.target.value);
            router.refresh();
          })
        }
        className={cn(
          "ctrl h-9 py-0 text-sm",
          !product.riceType && "border-amber-400 bg-amber-50",
        )}
      >
        {!product.riceType && <option value="">Choose type…</option>}
        {RICE_TYPES.map((t) => (
          <option key={t.value} value={t.value}>{t.label}</option>
        ))}
      </select>

      <Stat label="Opens" value={product.clicks} />
      <Stat label="Seen" value={product.impressions} />
    </li>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <p className="col-start-2 text-sm sm:col-start-auto sm:text-right">
      <span className="font-semibold tabular-nums text-husk">{value.toLocaleString()}</span>
      <span className="ml-1 text-xs text-husk-soft sm:hidden">{label.toLowerCase()}</span>
    </p>
  );
}
