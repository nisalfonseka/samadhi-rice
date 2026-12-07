"use server";

import { redirect } from "next/navigation";
import { switchOrderToCod, OrderError } from "@/lib/services/order.service";

/** Card payment didn't go through — keep the order, pay cash on delivery instead. */
export async function payCashInstead(formData: FormData) {
  const orderNo = String(formData.get("orderNo") ?? "");
  try {
    await switchOrderToCod(orderNo);
  } catch (e) {
    if (!(e instanceof OrderError)) throw e;
  }
  redirect(`/order/${encodeURIComponent(orderNo)}`);
}
