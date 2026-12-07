"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import type { ProductFormState } from "@/app/admin/actions";
import ImageUploader from "@/components/admin/ImageUploader";
import { cn } from "@/lib/utils";
import { RICE_TYPES } from "@/lib/rice-type";

type Initial = {
  name?: string;
  slug?: string;
  categoryId?: string | null;
  variety?: string | null;
  sinhala?: string | null;
  note?: string | null;
  description?: string | null;
  cookingTips?: string | null;
  pricePerKg?: number;
  stockKg?: number;
  riceType?: string | null;
  clicks?: number;
  impressions?: number;
  grainLight?: string | null;
  grainMid?: string | null;
  grainDark?: string | null;
  images?: string[];
  discountPercent?: number;
};

function slugify(s: string) {
  return s
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/**
 * Add / edit a product. Ordered the way an owner thinks about it:
 * what is it → what does it cost → what does it look like → where it shows.
 * Rarely-touched fields live under "More options".
 */
export default function ProductForm({
  action,
  categories,
  initial,
  submitLabel,
}: {
  action: (prev: ProductFormState, formData: FormData) => Promise<ProductFormState>;
  categories: { id: string; name: string }[];
  initial?: Initial;
  submitLabel: string;
}) {
  const [state, formAction, pending] = useActionState(action, undefined);
  const [name, setName] = useState(initial?.name ?? "");
  const [slug, setSlug] = useState(initial?.slug ?? "");
  const [slugEdited, setSlugEdited] = useState(Boolean(initial?.slug));

  return (
    <form action={formAction} className="grid max-w-5xl gap-5 lg:grid-cols-[1fr_20rem]">
      <div className="space-y-5">
        {state?.error && (
          <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
            {state.error}
          </p>
        )}

        <Panel title="Product">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Name" className="sm:col-span-2">
              <input
                name="name"
                required
                className="ctrl"
                placeholder="e.g. Suwandel Rice"
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  if (!slugEdited) setSlug(slugify(e.target.value));
                }}
              />
            </Field>
            <fieldset className="sm:col-span-2">
              <legend className="mb-1.5 text-sm font-medium text-husk">Rice type</legend>
              <div className="grid gap-2 sm:grid-cols-2">
                {RICE_TYPES.map((t) => (
                  <label
                    key={t.value}
                    className="flex cursor-pointer items-start gap-3 rounded-xl border border-husk/15 bg-white p-3 text-sm transition-colors hover:border-husk/35 has-[:checked]:border-paddy-900 has-[:checked]:bg-paddy-50"
                  >
                    <input
                      type="radio"
                      name="riceType"
                      value={t.value}
                      required
                      defaultChecked={initial?.riceType === t.value}
                      className="mt-0.5 h-4 w-4 accent-paddy-800"
                    />
                    <span>
                      <span className="font-medium text-husk">{t.label}</span>
                      <span className="block text-xs text-husk-soft">{t.hint}</span>
                    </span>
                  </label>
                ))}
              </div>
              <p className="mt-1.5 text-xs text-husk-soft">
                Decides which homepage section it appears in.
              </p>
            </fieldset>
            <Field label="Category">
              <select name="categoryId" defaultValue={initial?.categoryId ?? ""} className="ctrl">
                <option value="">Choose a category</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </Field>
            <Field label="Variety" hint="e.g. Red raw rice · wholegrain">
              <input name="variety" className="ctrl" defaultValue={initial?.variety ?? ""} />
            </Field>
            <Field label="Short description" hint="One line shown on product cards" className="sm:col-span-2">
              <input name="note" className="ctrl" defaultValue={initial?.note ?? ""} />
            </Field>
            <Field label="Full description" className="sm:col-span-2">
              <textarea name="description" className="ctrl min-h-28 resize-y" defaultValue={initial?.description ?? ""} />
            </Field>
          </div>
        </Panel>

        <Panel title="Price & stock">
          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="Price per kg (Rs.)">
              <input name="pricePerKg" type="number" min={0} required className="ctrl" defaultValue={initial?.pricePerKg ?? ""} />
            </Field>
            <Field label="Stock (kg)">
              <input name="stockKg" type="number" min={0} required className="ctrl" defaultValue={initial?.stockKg ?? ""} />
            </Field>
            <Field label="Sale discount %" hint="0 for none">
              <input name="discountPercent" type="number" min={0} max={90} className="ctrl" defaultValue={initial?.discountPercent ?? 0} />
            </Field>
          </div>
        </Panel>

        <Panel title="Photos">
          <ImageUploader name="images" initial={initial?.images} />
        </Panel>

        <details className="group rounded-2xl border border-husk/10 bg-white">
          <summary className="flex cursor-pointer list-none items-center justify-between px-5 py-4 text-sm font-medium text-husk">
            More options
            <span className="text-husk-soft transition-transform group-open:rotate-45" aria-hidden>+</span>
          </summary>
          <div className="grid gap-4 border-t border-husk/10 px-5 py-5 sm:grid-cols-2">
            <Field label="Sinhala name">
              <input name="sinhala" className="ctrl" defaultValue={initial?.sinhala ?? ""} />
            </Field>
            <Field label="Web address" hint={`samadhirice.lk/shop/${slug || "…"}`}>
              <input
                name="slug"
                className="ctrl"
                value={slug}
                onChange={(e) => {
                  setSlug(slugify(e.target.value));
                  setSlugEdited(true);
                }}
              />
            </Field>
            <Field label="Cooking tips" className="sm:col-span-2">
              <textarea name="cookingTips" className="ctrl min-h-20 resize-y" defaultValue={initial?.cookingTips ?? ""} />
            </Field>
            <div className="sm:col-span-2">
              <p className="mb-2 text-sm font-medium text-husk">Pack colours</p>
              <p className="mb-3 text-xs text-husk-soft">Used for the drawn rice bag when there is no photo.</p>
              <div className="flex flex-wrap gap-5">
                {([
                  ["grainLight", "Light", initial?.grainLight ?? "#f3ead4"],
                  ["grainMid", "Mid", initial?.grainMid ?? "#e3d2a6"],
                  ["grainDark", "Dark", initial?.grainDark ?? "#c7ad70"],
                ] as const).map(([n, label, val]) => (
                  <label key={n} className="flex items-center gap-2 text-sm text-husk-soft">
                    <input type="color" name={n} defaultValue={val} className="h-9 w-12 cursor-pointer rounded border border-husk/15 bg-transparent" />
                    {label}
                  </label>
                ))}
              </div>
            </div>
          </div>
        </details>
      </div>

      {/* side: visibility + save */}
      <div className="space-y-5 lg:sticky lg:top-6 lg:self-start">
        <Panel title="Homepage">
          <p className="text-sm text-husk-soft">
            Placement is automatic. Products shoppers open and see most move to the top of
            every section. A sale discount puts it under &ldquo;On offer&rdquo;.
          </p>
          {initial?.clicks !== undefined && (
            <dl className="mt-4 grid grid-cols-2 gap-3 border-t border-husk/10 pt-4 text-sm">
              <div>
                <dt className="text-xs text-husk-soft">Page opens</dt>
                <dd className="font-semibold tabular-nums text-husk">{initial.clicks.toLocaleString()}</dd>
              </div>
              <div>
                <dt className="text-xs text-husk-soft">Times seen</dt>
                <dd className="font-semibold tabular-nums text-husk">{(initial.impressions ?? 0).toLocaleString()}</dd>
              </div>
            </dl>
          )}
        </Panel>

        <div className="flex items-center gap-3">
          <button
            type="submit"
            disabled={pending}
            className={cn(
              "flex-1 rounded-full px-6 py-3 font-medium text-white transition-colors",
              pending ? "bg-husk/60" : "bg-paddy-900 hover:bg-paddy-950",
            )}
          >
            {pending ? "Saving…" : submitLabel}
          </button>
          <Link href="/admin/products" className="px-2 text-sm font-medium text-husk-soft hover:text-husk">
            Cancel
          </Link>
        </div>
      </div>
    </form>
  );
}

function Panel({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-2xl border border-husk/10 bg-white p-5">
      <h2 className="mb-4 text-sm font-semibold text-husk">{title}</h2>
      {children}
    </section>
  );
}

function Field({
  label,
  hint,
  className,
  children,
}: {
  label: string;
  hint?: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <label className={cn("block", className)}>
      <span className="mb-1.5 block text-sm font-medium text-husk">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-xs text-husk-soft">{hint}</span>}
    </label>
  );
}
