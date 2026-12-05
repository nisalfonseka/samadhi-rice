import { getSettings } from "@/lib/services/settings.service";
import CheckoutClient from "./CheckoutClient";

export const dynamic = "force-dynamic";

export default async function CheckoutPage() {
  const s = await getSettings();
  return (
    <CheckoutClient
      config={{
        codEnabled: s.codEnabled,
        cardEnabled: s.payhereEnabled,
        deliveryFeeFlat: s.deliveryFeeFlat,
        freeDeliveryEnabled: s.freeDeliveryEnabled,
        freeDeliveryThreshold: s.freeDeliveryThreshold,
      }}
    />
  );
}
