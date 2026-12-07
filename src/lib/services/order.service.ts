import { prisma } from "@/lib/db";
import { priceFor, onlinePaymentDiscount } from "@/lib/pricing";
import { getSettings, deliveryFeeFrom } from "@/lib/services/settings.service";
import { after } from "next/server";
import { sendOrderConfirmation } from "@/lib/services/email.service";
import { notifyAdminNewOrder, notifyOrderSms } from "@/lib/services/sms.service";
import { payhereConfig } from "@/lib/payhere";
import { randomInt } from "node:crypto";
import { reconcileCardPayment } from "@/lib/services/payment.service";

export class OrderError extends Error {}

const MAX_WEIGHT_KG = 100;

export type CreateOrderInput = {
  customerName: string;
  email?: string;
  phone: string;
  addressLine: string;
  city: string;
  district?: string;
  notes?: string;
  paymentMethod: "COD" | "PAYHERE";
  items: { slug: string; weight: number; qty: number }[];
  /** set when the order is placed by a logged-in customer */
  userId?: string;
};

// Order numbers open the customer's order page, so the random part must not
// be guessable: crypto randomness, no look-alike characters.
const ORDER_ALPHABET = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";
function generateOrderNo(): string {
  const t = Date.now().toString(36).toUpperCase().slice(-5);
  let r = "";
  for (let i = 0; i < 5; i++) r += ORDER_ALPHABET[randomInt(ORDER_ALPHABET.length)];
  return `SR-${t}${r}`;
}

/**
 * Creates an order. Prices, weights and totals are ALWAYS recomputed from the
 * database — the client's prices are never trusted.
 */
export async function createOrder(input: CreateOrderInput) {
  const slugs = [...new Set(input.items.map((i) => i.slug))];
  const products = await prisma.product.findMany({
    where: { slug: { in: slugs } },
  });
  const bySlug = new Map(products.map((p) => [p.slug, p]));

  const items: {
    productId: string;
    name: string;
    weightKg: number;
    unitPrice: number;
    quantity: number;
  }[] = [];
  let subtotal = 0;

  for (const i of input.items) {
    const product = bySlug.get(i.slug);
    if (!product) throw new OrderError(`Product not found: ${i.slug}`);
    const w = Math.floor(i.weight);
    if (w < 1 || w > MAX_WEIGHT_KG)
      throw new OrderError(`Weight must be 1–${MAX_WEIGHT_KG}kg`);
    if (product.stockKg <= 0)
      throw new OrderError(`${product.name} is out of stock`);

    const qty = Math.max(1, Math.min(99, Math.floor(i.qty)));
    const unitPrice = priceFor(
      product.pricePerKg,
      w,
      product.discountPercent ?? 0,
    );
    subtotal += unitPrice * qty;
    items.push({
      productId: product.id,
      name: product.name,
      weightKg: i.weight,
      unitPrice,
      quantity: qty,
    });
  }

  if (items.length === 0) throw new OrderError("Your cart is empty");

  const settings = await getSettings();
  const isOnline = input.paymentMethod === "PAYHERE";
  if (isOnline && !(settings.payhereEnabled && payhereConfig().configured))
    throw new OrderError("Card payments are not available right now");
  if (!isOnline && !settings.codEnabled)
    throw new OrderError("Cash on delivery is not available right now");

  const deliveryFee = deliveryFeeFrom(settings, subtotal);
  // the one standing offer: 5% off the rice when paying online by card
  const discount = isOnline ? onlinePaymentDiscount(subtotal) : 0;
  const total = subtotal - discount + deliveryFee;

  // ensure a unique order number
  let orderNo = generateOrderNo();
  for (let attempt = 0; attempt < 4; attempt++) {
    const clash = await prisma.order.findUnique({ where: { orderNo } });
    if (!clash) break;
    orderNo = generateOrderNo();
  }

  const order = await prisma.order.create({
    data: {
      orderNo,
      userId: input.userId ?? null,
      customerName: input.customerName,
      email: input.email ?? "",
      phone: input.phone,
      addressLine: input.addressLine,
      city: input.city,
      district: input.district || null,
      notes: input.notes || null,
      paymentMethod: input.paymentMethod,
      paymentStatus: "PENDING",
      status: "PENDING",
      subtotal,
      deliveryFee,
      discount,
      total,
      items: { create: items },
    },
    include: { items: true },
  });

  // Cash orders are confirmed now. Card orders stay quiet until PayHere
  // reports the payment (see /api/payhere/notify), so nobody gets an
  // "order placed" message for a payment they abandoned.
  if (!isOnline) await notifyOrderPlaced(order);

  return order;
}

export async function getOrderByNo(orderNo: string) {
  return prisma.order.findUnique({
    where: { orderNo },
    include: { items: true },
  });
}

type PlacedOrder = Awaited<ReturnType<typeof getOrderByNo>> & {};

/** Customer email + SMS and the admin alert for a newly placed / paid order. */
export async function notifyOrderPlaced(order: NonNullable<PlacedOrder>) {
  await sendOrderConfirmation({
    orderNo: order.orderNo,
    email: order.email,
    customerName: order.customerName,
    total: order.total,
    subtotal: order.subtotal,
    deliveryFee: order.deliveryFee,
    discount: order.discount,
    paymentMethod: order.paymentMethod,
    status: order.status,
    items: order.items,
  });
  // SMS goes out after the response so nothing waits on text.lk
  after(() =>
    Promise.all([notifyOrderSms(order, "PLACED"), notifyAdminNewOrder(order)]),
  );
}

/**
 * A card payment didn't go through and the customer chose to pay cash
 * instead: drop the card discount, switch to COD and send the usual
 * "order placed" messages.
 */
export async function switchOrderToCod(orderNo: string) {
  const order = await getOrderByNo(orderNo);
  if (!order) throw new OrderError("Order not found");
  if (order.paymentMethod !== "PAYHERE" || order.paymentStatus === "PAID" || order.status !== "PENDING")
    throw new OrderError("This order can no longer be changed");
  const settings = await getSettings();
  if (!settings.codEnabled) throw new OrderError("Cash on delivery is not available right now");
  // the card payment may have gone through a moment ago — never switch a paid order
  if (await reconcileCardPayment(order))
    throw new OrderError("Your card payment has just come through — nothing to pay on delivery");

  // only if it is still an unpaid card order at this exact moment
  const res = await prisma.order.updateMany({
    where: { id: order.id, paymentMethod: "PAYHERE", status: "PENDING", NOT: { paymentStatus: "PAID" } },
    data: {
      paymentMethod: "COD",
      paymentStatus: "PENDING",
      discount: 0,
      total: order.subtotal + order.deliveryFee,
    },
  });
  if (res.count !== 1) throw new OrderError("This order can no longer be changed");
  const updated = await getOrderByNo(order.orderNo);
  if (updated) await notifyOrderPlaced(updated);
  return updated;
}
