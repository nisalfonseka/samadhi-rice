"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCart } from "@/providers/CartProvider";
import { formatLKR, onlinePaymentDiscount, ONLINE_PAYMENT_DISCOUNT_PERCENT } from "@/lib/pricing";
import { cn } from "@/lib/utils";

const DISTRICTS = [
  "Colombo", "Gampaha", "Kalutara", "Kandy", "Matale", "Nuwara Eliya",
  "Galle", "Matara", "Hambantota", "Jaffna", "Kilinochchi", "Mannar",
  "Vavuniya", "Mullaitivu", "Batticaloa", "Ampara", "Trincomalee",
  "Kurunegala", "Puttalam", "Anuradhapura", "Polonnaruwa", "Badulla",
  "Monaragala", "Ratnapura", "Kegalle",
];

type Form = {
  customerName: string;
  email: string;
  phone: string;
  addressLine: string;
  city: string;
  district: string;
  notes: string;
};

const EMPTY: Form = {
  customerName: "",
  email: "",
  phone: "",
  addressLine: "",
  city: "",
  district: "",
  notes: "",
};

export type CheckoutConfig = {
  codEnabled: boolean;
  cardEnabled: boolean;
  deliveryFeeFlat: number;
  freeDeliveryEnabled: boolean;
  freeDeliveryThreshold: number;
};

export default function CheckoutClient({ config }: { config: CheckoutConfig }) {
  const router = useRouter();
  const { lines, subtotal, setQty, remove, clear } = useCart();
  const [mounted, setMounted] = useState(false);
  const [form, setForm] = useState<Form>(EMPTY);
  const [errors, setErrors] = useState<Partial<Record<keyof Form, string>>>({});
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);
  const [serverError, setServerError] = useState("");
  const [shake, setShake] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => queueMicrotask(() => setMounted(true)), []);

  const [pay, setPay] = useState<"COD" | "PAYHERE">(
    config.codEnabled || !config.cardEnabled ? "COD" : "PAYHERE",
  );
  const fee =
    config.freeDeliveryEnabled && subtotal >= config.freeDeliveryThreshold
      ? 0
      : config.deliveryFeeFlat;
  const cardSaving = onlinePaymentDiscount(subtotal);
  const discount = pay === "PAYHERE" ? cardSaving : 0;
  const total = subtotal - discount + fee;

  const set = (key: keyof Form, value: string) =>
    setForm((f) => ({ ...f, [key]: value }));

  const validate = () => {
    const e: Partial<Record<keyof Form, string>> = {};
    if (form.customerName.trim().length < 2) e.customerName = "Please enter your name";
    if (form.phone.trim().length < 7) e.phone = "Enter a valid phone number";
    if (form.addressLine.trim().length < 6) e.addressLine = "Enter your full address";
    if (form.city.trim().length < 2) e.city = "Enter your city / town";
    if (form.email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(form.email))
      e.email = "Enter a valid email";
    setErrors(e);

    const hasErrors = Object.keys(e).length > 0;
    if (hasErrors) {
      // Shake the submit button for tactile feedback
      setShake(true);
      setTimeout(() => setShake(false), 600);
      
      if (typeof window !== "undefined" && window.navigator && window.navigator.vibrate) {
         window.navigator.vibrate([200]);
      }

      // Scroll to the first field with an error so mobile users see it
      requestAnimationFrame(() => {
        setTimeout(() => {
          const firstErr = formRef.current?.querySelector("[data-field-error]");
          if (firstErr) {
            firstErr.scrollIntoView({ behavior: "smooth", block: "center" });
          }
        }, 100);
      });
    }
    return !hasErrors;
  };

  const submit = async (ev: React.FormEvent) => {
    ev.preventDefault();
    setServerError("");
    if (!validate()) return;
    setSubmitting(true);
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          paymentMethod: pay,
          items: lines.map((l) => ({ slug: l.slug, weight: l.weight, qty: l.qty })),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setServerError(data.error || "Something went wrong. Please try again.");
        setSubmitting(false);
        return;
      }
      setDone(true);
      clear();
      if (pay === "PAYHERE") {
        // full navigation: /pay posts the signed order on to PayHere
        window.location.assign(`/pay/${data.orderNo}`);
      } else {
        router.push(`/order/${data.orderNo}`);
      }
    } catch {
      setServerError("Network error. Please check your connection and retry.");
      setSubmitting(false);
    }
  };

  if (done) {
    return (
      <div className="bg-paper grid min-h-screen place-items-center px-6 text-center">
        <p className="font-display text-2xl text-husk">
          {pay === "PAYHERE" ? "Taking you to secure payment…" : "Placing your order…"}
        </p>
      </div>
    );
  }

  if (mounted && lines.length === 0) {
    return (
      <div className="bg-paper grid min-h-screen place-items-center px-6">
        <div className="flex flex-col items-center text-center">
          <h1 className="font-display text-3xl text-husk">Your basket is empty</h1>
          <p className="mt-3 text-husk-soft">Add some rice before checking out.</p>
          <Link
            href="/shop"
            className="mt-6 rounded-full bg-paddy-800 px-7 py-3.5 font-medium text-rice-50 transition-colors hover:bg-paddy-900"
          >
            Browse the harvest
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-paper min-h-screen">
      <form
        ref={formRef}
        onSubmit={submit}
        className="mx-auto grid max-w-7xl gap-10 px-5 pb-24 pt-32 sm:px-8 sm:pt-36 lg:grid-cols-[1.5fr_1fr] lg:gap-14"
      >
        {/* left — details */}
        <div>
          <nav className="mb-6 flex items-center gap-2 text-xs uppercase tracking-widest text-husk-soft">
            <Link href="/shop" className="hover:text-paddy-700">Shop</Link>
            <span aria-hidden>/</span>
            <span className="text-husk">Checkout</span>
          </nav>
          <h1 className="font-display text-[clamp(2rem,4vw,3rem)] font-medium text-husk">
            Checkout
          </h1>
          <p className="mt-2 text-husk-soft">
            No account needed — just tell us where to deliver.
          </p>

          {/* delivery details */}
          <section className="mt-10">
            <h2 className="font-display text-xl text-husk">Delivery details</h2>
            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <Field label="Full name" error={errors.customerName} className="sm:col-span-2">
                <input className="ctrl" value={form.customerName} onChange={(e) => set("customerName", e.target.value)} placeholder="Nimal Perera" />
              </Field>
              <Field label="Phone" error={errors.phone}>
                <input className="ctrl" value={form.phone} onChange={(e) => set("phone", e.target.value)} placeholder="07X XXX XXXX" inputMode="tel" />
              </Field>
              <Field label="Email (optional)" error={errors.email}>
                <input className="ctrl" value={form.email} onChange={(e) => set("email", e.target.value)} placeholder="you@email.lk" inputMode="email" />
              </Field>
              <Field label="Address" error={errors.addressLine} className="sm:col-span-2">
                <input className="ctrl" value={form.addressLine} onChange={(e) => set("addressLine", e.target.value)} placeholder="No. 12, Temple Road, Kotte" />
              </Field>
              <Field label="City / Town" error={errors.city}>
                <input className="ctrl" value={form.city} onChange={(e) => set("city", e.target.value)} placeholder="Nugegoda" />
              </Field>
              <Field label="District">
                <select className="ctrl" value={form.district} onChange={(e) => set("district", e.target.value)}>
                  <option value="">Select district</option>
                  {DISTRICTS.map((d) => <option key={d} value={d}>{d}</option>)}
                </select>
              </Field>
              <Field label="Delivery notes (optional)" className="sm:col-span-2">
                <textarea className="ctrl min-h-20 resize-y" value={form.notes} onChange={(e) => set("notes", e.target.value)} placeholder="Landmark, preferred time, gate code…" />
              </Field>
            </div>
          </section>

          {/* payment */}
          <section className="mt-10">
            <h2 className="font-display text-xl text-husk">Payment</h2>
            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              <PayOption
                checked={pay === "COD"}
                disabled={!config.codEnabled}
                onSelect={() => setPay("COD")}
                title="Cash on delivery"
                body="Pay the courier in cash when your rice arrives."
              />
              <PayOption
                checked={pay === "PAYHERE"}
                disabled={!config.cardEnabled}
                onSelect={() => setPay("PAYHERE")}
                title="Card / online"
                body={
                  config.cardEnabled
                    ? `Pay securely by card and save ${formatLKR(cardSaving)}.`
                    : "Coming soon."
                }
                tag={`${ONLINE_PAYMENT_DISCOUNT_PERCENT}% off`}
              />
            </div>
          </section>
        </div>

        {/* right — summary */}
        <aside className="lg:sticky lg:top-28 lg:self-start">
          <div className="rounded-3xl border border-husk/10 bg-rice-50 p-6 shadow-[0_18px_44px_-32px_rgba(34,31,23,0.5)]">
            <h2 className="font-display text-xl text-husk">Order summary</h2>

            <ul className="mt-5 divide-y divide-husk/10">
              {lines.map((l) => (
                <li key={`${l.slug}-${l.weight}`} className="flex items-center gap-3 py-3">
                  <div className="flex-1">
                    <p className="font-medium text-husk">{l.name}</p>
                    <p className="text-xs text-husk-soft">{l.weight}kg pack</p>
                    <div className="mt-1 flex items-center gap-2">
                      <div className="flex items-center rounded-full border border-husk/15">
                        <button type="button" onClick={() => setQty(l.slug, l.weight, l.qty - 1)} aria-label="Decrease" className="grid h-7 w-7 place-items-center text-husk">−</button>
                        <span className="w-6 text-center text-sm">{l.qty}</span>
                        <button type="button" onClick={() => setQty(l.slug, l.weight, l.qty + 1)} aria-label="Increase" className="grid h-7 w-7 place-items-center text-husk">+</button>
                      </div>
                      <button type="button" onClick={() => remove(l.slug, l.weight)} className="text-xs text-husk-soft underline-offset-2 hover:underline">remove</button>
                    </div>
                  </div>
                  <span className="font-semibold text-husk">{formatLKR(l.price * l.qty)}</span>
                </li>
              ))}
            </ul>

            <dl className="mt-4 space-y-1.5 border-t border-husk/10 pt-4 text-sm">
              <div className="flex justify-between text-husk-soft"><dt>Subtotal</dt><dd>{formatLKR(subtotal)}</dd></div>
              {discount > 0 && (
                <div className="flex justify-between text-paddy-700"><dt>Card payment discount ({ONLINE_PAYMENT_DISCOUNT_PERCENT}%)</dt><dd>− {formatLKR(discount)}</dd></div>
              )}
              <div className="flex justify-between text-husk-soft"><dt>Delivery</dt><dd>{fee === 0 ? "Free" : formatLKR(fee)}</dd></div>
              <div className="flex justify-between pt-2 font-display text-xl text-husk"><dt>Total</dt><dd>{formatLKR(total)}</dd></div>
            </dl>

            {serverError && (
              <p className="mt-4 rounded-xl bg-clay-500/10 px-4 py-3 text-sm text-clay-700">{serverError}</p>
            )}

            {Object.keys(errors).length > 0 && (
              <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3">
                <p className="flex items-center gap-2 text-sm font-semibold text-red-700">
                  <svg viewBox="0 0 20 20" fill="currentColor" className="h-4 w-4 shrink-0">
                    <path fillRule="evenodd" d="M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0ZM8.94 6.94a.75.75 0 1 1-1.06-1.06.75.75 0 0 1 1.06 1.06ZM10 8a.75.75 0 0 1 .75.75v4.5a.75.75 0 0 1-1.5 0v-4.5A.75.75 0 0 1 10 8Z" clipRule="evenodd" />
                  </svg>
                  Please fix the following:
                </p>
                <ul className="mt-1.5 space-y-0.5 pl-6 text-xs text-red-600">
                  {Object.values(errors).map((msg, i) => (
                    <li key={i} className="list-disc">{msg}</li>
                  ))}
                </ul>
              </div>
            )}

            <button
              type="submit"
              disabled={submitting || lines.length === 0}
              className={cn(
                "mt-5 flex w-full items-center justify-center gap-2 rounded-full py-4 font-medium text-rice-50 transition-all duration-300",
                submitting ? "bg-paddy-600" : "bg-paddy-800 active:scale-[0.97] lg:hover:bg-paddy-900 lg:hover:-translate-y-0.5",
                shake && "animate-[headShake_0.6s_ease-in-out] bg-red-600",
              )}
            >
              {submitting ? "Placing order…" : shake ? "Please fix errors above" : `Place order · ${formatLKR(total)}`}
            </button>
            <p className="mt-3 text-center text-xs text-husk-soft">
              {pay === "COD"
                ? `You'll pay ${formatLKR(total)} in cash on delivery.`
                : `You'll pay ${formatLKR(total)} by card — ${ONLINE_PAYMENT_DISCOUNT_PERCENT}% saved.`}
            </p>
          </div>
        </aside>
      </form>
    </div>
  );
}

function Field({
  label,
  error,
  className,
  children,
}: {
  label: string;
  error?: string;
  className?: string;
  children: React.ReactNode;
}) {
  const hasError = !!error;
  return (
    <label className={cn("block", className)} {...(hasError ? { "data-field-error": true } : {})}>
      <span className="mb-1.5 block text-sm font-medium text-husk">{label}</span>
      <div className={cn(hasError && "[&>.ctrl]:border-red-400 [&>.ctrl]:bg-red-50/40")}>
        {children}
      </div>
      {error && (
        <span className="mt-1.5 flex items-center gap-1 text-[0.8rem] font-medium text-red-600">
          <svg viewBox="0 0 16 16" fill="currentColor" className="h-3.5 w-3.5 shrink-0">
            <path fillRule="evenodd" d="M8 15A7 7 0 1 0 8 1a7 7 0 0 0 0 14ZM8 4a.75.75 0 0 1 .75.75v3.5a.75.75 0 0 1-1.5 0v-3.5A.75.75 0 0 1 8 4Zm0 8a.75.75 0 1 0 0-1.5.75.75 0 0 0 0 1.5Z" clipRule="evenodd" />
          </svg>
          {error}
        </span>
      )}
    </label>
  );
}

function PayOption({
  checked,
  disabled,
  onSelect,
  title,
  body,
  tag,
}: {
  checked: boolean;
  disabled?: boolean;
  onSelect: () => void;
  title: string;
  body: string;
  tag?: string;
}) {
  return (
    <label
      className={cn(
        "relative flex items-start gap-3 rounded-2xl border bg-rice-50 p-4 transition-colors",
        disabled ? "cursor-not-allowed opacity-55" : "cursor-pointer",
        checked ? "border-paddy-900 ring-1 ring-paddy-900" : "border-husk/15 hover:border-husk/40",
      )}
    >
      <input
        type="radio"
        name="pay"
        checked={checked}
        disabled={disabled}
        onChange={onSelect}
        className="mt-1 accent-paddy-800"
      />
      <span className="min-w-0">
        <span className="flex items-center gap-2 font-medium text-husk">
          {title}
          {tag && (
            <span className="rounded-full bg-paddy-700 px-2 py-0.5 text-[0.68rem] font-semibold text-rice-50">
              {tag}
            </span>
          )}
        </span>
        <span className="mt-0.5 block text-sm text-husk-soft">{body}</span>
      </span>
    </label>
  );
}
