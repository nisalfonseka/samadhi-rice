import { getSettings } from "@/lib/services/settings.service";
import CheckoutClient from "./CheckoutClient";
import { payhereConfig } from "@/lib/payhere";

export const dynamic = "force-dynamic";

export default async function CheckoutPage() {
  const s = await getSettings();
  return (
    <CheckoutClient
      config={{
        codEnabled: s.codEnabled,
        // card needs the admin switch AND real PayHere keys
        cardEnabled: s.payhereEnabled && payhereConfig().configured,
        deliveryFeeFlat: s.deliveryFeeFlat,
        freeDeliveryEnabled: s.freeDeliveryEnabled,
        freeDeliveryThreshold: s.freeDeliveryThreshold,
      }}
    />
  );
}
