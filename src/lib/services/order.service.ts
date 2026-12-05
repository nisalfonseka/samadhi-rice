import { prisma } from "@/lib/db";
import { priceFor, onlinePaymentDiscount } from "@/lib/pricing";
import { getSettings, deliveryFeeFrom } from "@/lib/services/settings.service";
import { after } from "next/server";
import { sendOrderConfirmation } from "@/lib/services/email.service";
import { notifyAdminNewOrder, notifyOrderSms } from "@/lib/services/sms.service";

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

function generateOrderNo(): string {
  const t = Date.now().toString(36).toUpperCase().slice(-6);
  const r = Math.random().toString(36).toUpperCase().slice(2, 5);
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
  if (isOnline && !settings.payhereEnabled)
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

  // SMS goes out after the response so checkout never waits on text.lk
  after(() =>
    Promise.all([notifyOrderSms(order, "PLACED"), notifyAdminNewOrder(order)]),
  );

  return order;
}

export async function getOrderByNo(orderNo: string) {
  return prisma.order.findUnique({
    where: { orderNo },
    include: { items: true },
  });
}
