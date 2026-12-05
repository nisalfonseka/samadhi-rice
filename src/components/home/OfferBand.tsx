import Link from "next/link";
import { ONLINE_PAYMENT_DISCOUNT_PERCENT } from "@/lib/pricing";

/**
 * The shop's one standing offer: pay by card / online and save 5%.
 * Sits last on the homepage, just above the footer. The discount itself is
 * applied server-side in order.service — this only explains it.
 * While card payments are switched off in settings it says "coming soon"
 * rather than promising something checkout can't do yet.
 */
export default function OfferBand({
  cardEnabled,
  codEnabled,
}: {
  cardEnabled: boolean;
  codEnabled: boolean;
}) {
  const pct = ONLINE_PAYMENT_DISCOUNT_PERCENT;

  return (
    <section id="offer" aria-labelledby="offer-title" className="bg-rice-100 px-4 pb-14 sm:px-8 sm:pb-20">
      <div className="mx-auto max-w-7xl">
        <div className="grid overflow-hidden rounded-3xl border border-paddy-900/15 bg-rice-50 md:grid-cols-[minmax(0,0.9fr)_minmax(0,1.6fr)]">
          {/* the number */}
          <div className="flex flex-col justify-between gap-6 bg-paddy-900 p-6 text-rice-50 sm:p-10">
            <p className="text-xs font-medium uppercase tracking-[0.18em] text-harvest-300">
              Current offer
            </p>
            <div>
              <p className="font-serif text-[clamp(4.5rem,11vw,7.5rem)] leading-[0.85] text-harvest-300">
                {pct}%
              </p>
              <p className="mt-2 text-lg font-medium">off when you pay by card</p>
            </div>
          </div>

          {/* the explanation */}
          <div className="flex flex-col justify-center p-6 sm:p-10">
            <div className="flex flex-wrap items-center gap-2">
              <h2 id="offer-title" className="text-2xl text-husk sm:text-3xl">
                Pay online, save on your rice
              </h2>
              {!cardEnabled && (
                <span className="rounded-full border border-harvest-600/40 bg-harvest-200/60 px-2.5 py-0.5 text-xs font-medium text-harvest-700">
                  Card payments coming soon
                </span>
              )}
            </div>
            <p className="mt-3 max-w-xl text-husk-soft">
              Choose <span className="font-medium text-husk">Card / online</span> at checkout and{" "}
              {pct}% comes off your rice total automatically. No code to enter.
            </p>

            <ul className="mt-6 grid gap-3 text-sm sm:grid-cols-3">
              {[
                ["Every order", "Any rice, any pack size."],
                ["Applied at checkout", "You see the saving before you pay."],
                ["On the rice total", "Delivery is charged as usual."],
              ].map(([title, body]) => (
                <li key={title} className="border-t border-husk/15 pt-3">
                  <p className="font-medium text-husk">{title}</p>
                  <p className="mt-0.5 text-husk-soft">{body}</p>
                </li>
              ))}
            </ul>

            <div className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-3">
              <Link
                href="/shop"
                className="inline-flex items-center gap-2 rounded-full bg-paddy-900 px-6 py-3 text-sm font-medium text-white transition-[transform,background-color] duration-200 hover:-translate-y-px hover:bg-paddy-950"
              >
                Shop rice
                <span aria-hidden>→</span>
              </Link>
              {codEnabled && (
                <p className="text-sm text-husk-soft">Prefer cash? Cash on delivery is available too.</p>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
