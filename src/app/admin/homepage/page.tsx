import Link from "next/link";
import { prisma } from "@/lib/db";
import { getSettings } from "@/lib/services/settings.service";
import ProductRankRow from "@/components/admin/ProductRankRow";
import { POPULAR_ORDER } from "@/lib/services/product.service";
import SectionToggleRow from "@/components/admin/SectionToggleRow";

export const dynamic = "force-dynamic";

export default async function AdminHomepageEditor() {
  const [settings, products] = await Promise.all([
    getSettings(),
    prisma.product.findMany({
      orderBy: POPULAR_ORDER,
    }),
  ]);

  const count = (t: string) => products.filter((p) => p.riceType === t).length;
  const offerCount = products.filter((p) => p.discountPercent > 0).length;
  const untyped = products.filter((p) => !p.riceType).length;

  return (
    <div>
      <header className="mb-8">
        <h1 className="font-display text-3xl text-husk">Homepage</h1>
        <p className="mt-1 text-husk-soft">
          Control everything visitors see on the storefront homepage.
        </p>
      </header>

      {/* hero */}
      <section className="mb-8 rounded-2xl border border-husk/10 bg-rice-50 p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-xl text-husk">Hero headline</h2>
            <p className="mt-1 text-husk-soft">{settings.heroHeadline}</p>
          </div>
          <Link
            href="/admin/settings"
            className="rounded-full border border-husk/15 px-4 py-2 text-sm font-medium text-husk hover:border-paddy-600"
          >
            Edit in Settings
          </Link>
        </div>
      </section>

      {/* products — ranked automatically */}
      <section className="mb-8">
        <div className="mb-3 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="font-display text-2xl text-husk">Product ranking</h2>
            <p className="max-w-2xl text-sm text-husk-soft">
              Automatic. Products shoppers open most rank first, then the ones seen most. The same
              order is used in every section. Top 4 show as Most popular; a sale discount puts a
              product under On offer.
            </p>
            <p className="mt-1.5 text-sm text-husk-soft">
              <strong className="text-husk">{count("TRADITIONAL")}</strong> Traditional ·{" "}
              <strong className="text-husk">{count("DAILY")}</strong> Daily use ·{" "}
              <strong className="text-husk">{offerCount}</strong> on offer
              {untyped > 0 && (
                <span className="text-amber-800"> · {untyped} without a type (shown under More rice)</span>
              )}
            </p>
          </div>
          <Link
            href="/admin/products/new"
            className="rounded-full bg-paddy-900 px-4 py-2 text-sm font-medium text-rice-50 hover:bg-paddy-950"
          >
            + New product
          </Link>
        </div>
        <div className="mb-1.5 hidden grid-cols-[2rem_1fr_9rem_5rem_5rem] gap-x-3 px-3 text-xs text-husk-soft sm:grid">
          <span className="text-center">#</span>
          <span>Product</span>
          <span>Rice type</span>
          <span className="text-right">Page opens</span>
          <span className="text-right">Times seen</span>
        </div>
        <ul className="space-y-2">
          {products.map((p, i) => (
            <ProductRankRow
              key={p.id}
              rank={i + 1}
              product={{
                id: p.id,
                name: p.name,
                riceType: p.riceType,
                discountPercent: p.discountPercent,
                clicks: p.clicks,
                impressions: p.impressions,
                grainMid: p.grainMid,
              }}
            />
          ))}
        </ul>
      </section>

      {/* sections */}
      <section className="mb-8">
        <div className="mb-3">
          <h2 className="font-display text-2xl text-husk">Page sections</h2>
          <p className="text-sm text-husk-soft">
            Toggle sections on or off. The Hero is always visible.
          </p>
        </div>
        <ul className="space-y-2">
          <SectionToggleRow
            settingKey="section_hot_products"
            label="Most popular"
            description="Top 4 products by popularity, right below the hero."
            enabled={settings.sectionHotProducts}
          />
          <SectionToggleRow
            settingKey="section_testimonials"
            label="Testimonials"
            description="Customer feedback, after the product sections."
            enabled={settings.sectionTestimonials}
          />
          <SectionToggleRow
            settingKey="section_blog_preview"
            label="Blog Preview"
            description="Latest recipes and articles teaser."
            enabled={settings.sectionBlogPreview}
          />
          <SectionToggleRow
            settingKey="section_newsletter"
            label="Newsletter"
            description="Email sign-up banner at the bottom."
            enabled={settings.sectionNewsletter}
          />
          <SectionToggleRow
            settingKey="section_offers"
            label="Card offer (5% off)"
            description="Explains the card-payment discount, just above the footer."
            enabled={settings.sectionOffers}
          />
        </ul>
      </section>

    </div>
  );
}
