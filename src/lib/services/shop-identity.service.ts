import { getSettings } from "@/lib/services/settings.service";
import { getBranches } from "@/lib/services/branch.service";

/**
 * The shop's real, published contact details — used on invoices, parcel
 * receipts and the footer. Branch + settings come from the admin; the
 * fallbacks are the shop's actual Kekirawa details, never placeholders.
 */
export type ShopIdentity = {
  name: string;
  website: string;
  branchName: string;
  addressLines: string[];
  phones: string[];
  email: string;
};

const FALLBACK: ShopIdentity = {
  name: "SamadhiRice",
  website: "samadhirice.lk",
  branchName: "Kekirawa Branch",
  addressLines: ["Thibbatuwewa", "Kekirawa, Anuradhapura, Sri Lanka"],
  phones: ["025 226 3805", "+94 71 314 4430"],
  email: "contact@samadhirice.lk",
};

const tidy = (s: string) => s.replace(/Srilanka/gi, "Sri Lanka").trim();

export async function getShopIdentity(): Promise<ShopIdentity> {
  const [s, branches] = await Promise.all([getSettings(), getBranches()]);
  const main = branches[0];

  const addressLines = main
    ? [main.address, main.city].map(tidy).filter(Boolean)
    : [s.addressLine1, s.addressCity].map(tidy).filter(Boolean);

  const phones = [main?.phone, s.contactPhone]
    .map((p) => (p ?? "").trim())
    .filter(Boolean)
    .filter((p, i, a) => a.indexOf(p) === i);

  return {
    name: FALLBACK.name,
    website: FALLBACK.website,
    branchName: main?.name ?? FALLBACK.branchName,
    addressLines: addressLines.length ? addressLines : FALLBACK.addressLines,
    phones: phones.length ? phones : FALLBACK.phones,
    email: s.contactEmail?.trim() || FALLBACK.email,
  };
}
