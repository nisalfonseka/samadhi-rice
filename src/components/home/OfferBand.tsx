import Link from "next/link";
import { ONLINE_PAYMENT_DISCOUNT_PERCENT } from "@/lib/pricing";

/**
 * The shop's one standing offer: pay by card / online and save 5%.
 * Sits last on the homepage, just above the footer. The discount itself is
 * applied server-side in order.service — this only explains it.
 */
export default function OfferBand() {
  const pct = ONLINE_PAYMENT_DISCOUNT_PERCENT;

  return (
    <section id="offer" aria-labelledby="offer-title" className="bg-rice-100 px-4 pb-14 sm:px-8 sm:pb-20">
      <div className="mx-auto max-w-7xl">
        <div className="grid overflow-hidden rounded-3xl border border-paddy-900/15 bg-rice-50 md:grid-cols-[minmax(0,0.75fr)_minmax(0,1.6fr)]">
          {/* the number */}
          <div className="flex flex-col justify-center gap-3 bg-paddy-900 p-6 text-rice-50 sm:px-10 sm:py-8">
            <p className="text-xs font-medium uppercase tracking-[0.18em] text-harvest-300">
              Current offer
            </p>
            <div>
              <p className="font-serif text-[clamp(3.5rem,7vw,5rem)] leading-[0.85] text-harvest-300">
                {pct}%
              </p>
              <p className="mt-1.5 text-base font-medium">off when you pay by card</p>
            </div>
          </div>

          {/* the explanation — kept to one line */}
          <div className="flex flex-col justify-center gap-4 p-6 sm:flex-row sm:items-center sm:justify-between sm:px-10 sm:py-8">
            <div>
              <h2 id="offer-title" className="text-xl text-husk sm:text-2xl">
                Pay online, save {pct}%
              </h2>
              <p className="mt-1 text-sm text-husk-soft">
                Applied automatically at checkout. No code needed.
              </p>
            </div>
            <Link
              href="/shop"
              className="inline-flex shrink-0 items-center gap-2 self-start rounded-full bg-paddy-900 px-5 py-2.5 text-sm font-medium text-white transition-[transform,background-color] duration-200 hover:-translate-y-px hover:bg-paddy-950 sm:self-auto"
            >
              Shop rice
              <span aria-hidden>→</span>
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
