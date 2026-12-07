"use client";

import { useEffect, useRef, useState } from "react";
import ProductCard from "@/components/shop/ProductCard";
import type { ProductDTO } from "@/lib/services/product.service";
import { cn } from "@/lib/utils";

/**
 * Traditional rice — the shop's flagship range, so it gets the one dark
 * panel on the homepage. Cards scroll sideways; the arrows only appear when
 * there are more cards than fit. Order comes from the popularity ranking.
 */
export default function TraditionalShowcase({ products }: { products: ProductDTO[] }) {
  const rail = useRef<HTMLDivElement>(null);
  const [atStart, setAtStart] = useState(true);
  const [atEnd, setAtEnd] = useState(true);

  useEffect(() => {
    const el = rail.current;
    if (!el) return;
    const update = () => {
      setAtStart(el.scrollLeft <= 4);
      setAtEnd(el.scrollLeft + el.clientWidth >= el.scrollWidth - 4);
    };
    update();
    el.addEventListener("scroll", update, { passive: true });
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => {
      el.removeEventListener("scroll", update);
      ro.disconnect();
    };
  }, []);

  if (products.length === 0) return null;

  const nudge = (dir: 1 | -1) => {
    const el = rail.current;
    if (el) el.scrollBy({ left: dir * el.clientWidth * 0.8, behavior: "smooth" });
  };
  const scrollable = !(atStart && atEnd);

  return (
    <section id="traditional" aria-labelledby="traditional-title" className="bg-rice-50 px-4 py-10 sm:px-8 sm:py-14">
      <div className="mx-auto max-w-7xl rounded-3xl bg-paddy-900 px-5 pb-4 pt-7 sm:px-10 sm:pb-6 sm:pt-10">
        <div className="flex items-center justify-between gap-4">
          <h2
            id="traditional-title"
            className="font-serif text-[clamp(1.9rem,4vw,2.9rem)] leading-[1.05] text-rice-50"
          >
            Traditional Sri Lankan rice
          </h2>

          {scrollable && (
            <div className="hidden shrink-0 gap-2 sm:flex">
              <Arrow dir={-1} disabled={atStart} onClick={() => nudge(-1)} />
              <Arrow dir={1} disabled={atEnd} onClick={() => nudge(1)} />
            </div>
          )}
        </div>

        {/* vertical padding gives the card hover-lift room inside the scroller */}
        <div
          ref={rail}
          className="no-scrollbar -mx-2 mt-6 flex snap-x snap-mandatory items-stretch overflow-x-auto pb-6 pt-2 sm:mt-8"
        >
          {products.map((p) => (
            <div key={p.slug} className="flex w-[16.5rem] shrink-0 snap-start px-2 sm:w-[18rem]">
              <ProductCard product={p} className="h-full w-full border-transparent" />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function Arrow({ dir, disabled, onClick }: { dir: 1 | -1; disabled: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={dir === 1 ? "Next varieties" : "Previous varieties"}
      className={cn(
        "grid h-10 w-10 place-items-center rounded-full border border-rice-50/25 text-rice-50 transition-colors",
        disabled ? "opacity-30" : "hover:border-harvest-300 hover:bg-harvest-300 hover:text-paddy-950",
      )}
    >
      <svg viewBox="0 0 24 24" fill="none" className="h-4 w-4" aria-hidden>
        <path
          d={dir === 1 ? "M5 12h13M12 5l7 7-7 7" : "M19 12H6M12 19l-7-7 7-7"}
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </button>
  );
}
