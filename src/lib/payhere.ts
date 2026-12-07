import { createHash } from "node:crypto";

/*
  PayHere Checkout API (hosted checkout — card details are only ever typed on
  PayHere's page, never on ours).
  Docs: https://support.payhere.lk/api-&-mobile-sdk/checkout-api

  Env:
    PAYHERE_MERCHANT_ID      merchant ID (sandbox or live)
    PAYHERE_MERCHANT_SECRET  secret for the domain the payment starts from
    PAYHERE_SANDBOX          "false" to go live; anything else = sandbox
    PAYHERE_NOTIFY_BASE_URL  optional public base URL for the server callback
                             (e.g. an ngrok URL while testing locally)
    PAYHERE_APP_ID           Business App ID (Merchant API) — lets us ask
    PAYHERE_APP_SECRET       PayHere directly whether an order was paid
    PAYHERE_ALLOW_SANDBOX    "true" to allow sandbox on a production deploy
                             (off by default: test cards must never buy real rice)
*/

const md5 = (s: string) => createHash("md5").update(s).digest("hex").toUpperCase();

export function payhereConfig() {
  const merchantId = (process.env.PAYHERE_MERCHANT_ID ?? "").trim();
  const secret = (process.env.PAYHERE_MERCHANT_SECRET ?? "").trim();
  const sandbox = (process.env.PAYHERE_SANDBOX ?? "true").trim().toLowerCase() !== "false";
  const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/+$/, "");
  const notifyBase = (process.env.PAYHERE_NOTIFY_BASE_URL ?? siteUrl).replace(/\/+$/, "");
  const appId = (process.env.PAYHERE_APP_ID ?? "").trim();
  const appSecret = (process.env.PAYHERE_APP_SECRET ?? "").trim();
  // A production deploy left on sandbox keys would let anyone "pay" with a
  // public test card and get real rice. Refuse unless explicitly allowed.
  // (the live shop runs on our own server, so recognise it by its address too)
  const liveSite =
    process.env.VERCEL_ENV === "production" || /^https:\/\/(www\.)?samadhirice\.lk$/i.test(siteUrl);
  const sandboxBlocked =
    sandbox &&
    liveSite &&
    (process.env.PAYHERE_ALLOW_SANDBOX ?? "").trim().toLowerCase() !== "true";
  return {
    merchantId,
    secret,
    sandbox,
    siteUrl,
    notifyBase,
    // the live URL must include www (PayHere error PH-0022 otherwise)
    checkoutUrl: sandbox
      ? "https://sandbox.payhere.lk/pay/checkout"
      : "https://www.payhere.lk/pay/checkout",
    apiBase: sandbox
      ? "https://sandbox.payhere.lk/merchant/v1"
      : "https://www.payhere.lk/merchant/v1",
    appId,
    appSecret,
    apiConfigured: appId.length >= 4 && appSecret.length >= 8,
    sandboxBlocked,
    configured: merchantId.length >= 4 && secret.length >= 8 && !sandboxBlocked,
  };
}

/** PayHere wants the amount with exactly two decimals and no separators. */
export const payhereAmount = (lkr: number) => lkr.toFixed(2);

function checkoutHash(merchantId: string, orderId: string, amount: string, currency: string, secret: string) {
  return md5(merchantId + orderId + amount + currency + md5(secret));
}

/** md5sig PayHere sends to notify_url. Compare in constant-ish time. */
export function verifyNotifySignature(p: {
  merchant_id: string;
  order_id: string;
  payhere_amount: string;
  payhere_currency: string;
  status_code: string;
  md5sig: string;
}) {
  const { secret, merchantId } = payhereConfig();
  if (!secret || p.merchant_id !== merchantId) return false;
  const expected = md5(p.merchant_id + p.order_id + p.payhere_amount + p.payhere_currency + p.status_code + md5(secret));
  const got = (p.md5sig ?? "").toUpperCase();
  if (got.length !== expected.length) return false;
  let diff = 0;
  for (let i = 0; i < got.length; i++) diff |= got.charCodeAt(i) ^ expected.charCodeAt(i);
  return diff === 0;
}

type PayOrder = {
  orderNo: string;
  customerName: string;
  email: string;
  phone: string;
  addressLine: string;
  city: string;
  district: string | null;
  total: number;
  items: { name: string; weightKg: number; quantity: number }[];
};

/** Everything the browser needs to POST the customer to PayHere. */
export function buildCheckoutForm(o: PayOrder) {
  const cfg = payhereConfig();
  const amount = payhereAmount(o.total);
  const currency = "LKR";
  const [first, ...rest] = o.customerName.trim().split(/\s+/);
  const itemsLabel =
    o.items.length === 1
      ? `${o.items[0].name} ${o.items[0].weightKg}kg x${o.items[0].quantity}`
      : `Order ${o.orderNo} (${o.items.reduce((n, i) => n + i.quantity, 0)} packs)`;

  const fields: Record<string, string> = {
    merchant_id: cfg.merchantId,
    return_url: `${cfg.siteUrl}/order/${o.orderNo}?payment=return`,
    cancel_url: `${cfg.siteUrl}/order/${o.orderNo}?payment=cancelled`,
    notify_url: `${cfg.notifyBase}/api/payhere/notify`,
    order_id: o.orderNo,
    items: itemsLabel.slice(0, 120),
    currency,
    amount,
    first_name: first || "Customer",
    last_name: rest.join(" ") || "-",
    // PayHere requires an email; guests may skip it at checkout
    email: o.email || "contact@samadhirice.lk",
    phone: o.phone,
    address: o.addressLine,
    city: o.city,
    country: "Sri Lanka",
    delivery_address: o.addressLine,
    delivery_city: o.city,
    delivery_country: "Sri Lanka",
    hash: checkoutHash(cfg.merchantId, o.orderNo, amount, currency, cfg.secret),
  };
  return { action: cfg.checkoutUrl, fields, sandbox: cfg.sandbox };
}

/** PayHere status_code → meaning. */
export const PAYHERE_STATUS = {
  "2": "success",
  "0": "pending",
  "-1": "cancelled",
  "-2": "failed",
  "-3": "chargedback",
} as const;

/* ------------------------------------------------------------------ */
/*  Merchant API — ask PayHere directly whether an order was paid.     */
/*  Docs: https://support.payhere.lk/api-&-mobile-sdk/retrieval-api    */
/*  Used when the notify call is late or can't reach us (localhost).   */
/* ------------------------------------------------------------------ */

let token: { value: string; expires: number } | null = null;

async function accessToken(): Promise<string | null> {
  const cfg = payhereConfig();
  if (!cfg.apiConfigured) return null;
  if (token && token.expires > Date.now()) return token.value;
  const res = await fetch(`${cfg.apiBase}/oauth/token`, {
    method: "POST",
    headers: {
      Authorization: `Basic ${Buffer.from(`${cfg.appId}:${cfg.appSecret}`).toString("base64")}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: "grant_type=client_credentials",
    cache: "no-store",
    signal: AbortSignal.timeout(6000),
  });
  if (!res.ok) throw new Error(`token ${res.status}`);
  const d = (await res.json()) as { access_token?: string; expires_in?: number };
  if (!d.access_token) throw new Error("no access token");
  // refresh a minute early
  token = { value: d.access_token, expires: Date.now() + Math.max(60, (d.expires_in ?? 600) - 60) * 1000 };
  return token.value;
}

export type PayhereLookup =
  | { found: false }
  | { found: true; paymentId: string; amount: string; currency: string; info: string; status: string };

let lastApiWarning = 0;

/**
 * The successful payment PayHere holds for this order, `{found:false}` if it
 * has none, or `null` when the API isn't set up / reachable / permitted
 * (callers then fall back to waiting for the notify call).
 */
export async function lookupPayherePayment(orderNo: string): Promise<PayhereLookup | null> {
  try {
    const t = await accessToken();
    if (!t) return null;
    const res = await fetch(
      `${payhereConfig().apiBase}/payment/search?order_id=${encodeURIComponent(orderNo)}`,
      {
        headers: { Authorization: `Bearer ${t}`, "Content-Type": "application/json" },
        cache: "no-store",
        signal: AbortSignal.timeout(6000),
      },
    );
    if (res.status === 401) token = null;
    const d = (await res.json().catch(() => ({}))) as {
      status?: number;
      msg?: string;
      data?: {
        payment_id?: string | number;
        order_id?: string;
        status?: string;
        currency?: string;
        amount?: number | string;
        payment_method?: { method?: string; card_no?: string };
      }[] | null;
    };
    if (d.status === 1 && Array.isArray(d.data)) {
      const p = d.data.find((x) => x.order_id === orderNo && String(x.status).toUpperCase() === "RECEIVED");
      if (!p) return { found: false };
      const tail = p.payment_method?.card_no?.replace(/\D/g, "").slice(-4);
      return {
        found: true,
        paymentId: String(p.payment_id ?? ""),
        amount: payhereAmount(Number(p.amount)),
        currency: String(p.currency ?? ""),
        info: `${p.payment_method?.method || "Card"}${tail ? ` ****${tail}` : ""}`,
        status: "RECEIVED",
      };
    }
    // "No payments found" comes back as status -1 with no data
    if (/no payments/i.test(d.msg ?? "")) return { found: false };
    throw new Error(d.msg || `HTTP ${res.status}`);
  } catch (e) {
    if (Date.now() - lastApiWarning > 10 * 60_000) {
      lastApiWarning = Date.now();
      console.warn("[payhere] payment lookup unavailable:", (e as Error).message);
    }
    return null;
  }
}
