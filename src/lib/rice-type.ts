/** How a product is grouped on the homepage. Chosen when the product is added. */
export const RICE_TYPES = [
  { value: "TRADITIONAL", label: "Traditional", hint: "Heirloom Sri Lankan varieties — Suwandel, Kalu Heenati…" },
  { value: "DAILY", label: "Daily use", hint: "Everyday rice for the family table — Nadu, Samba…" },
] as const;

export type RiceType = (typeof RICE_TYPES)[number]["value"];

export const RICE_TYPE_VALUES = RICE_TYPES.map((t) => t.value) as [RiceType, ...RiceType[]];

export const riceTypeLabel = (v: string | null | undefined) =>
  RICE_TYPES.find((t) => t.value === v)?.label ?? "Not set";
