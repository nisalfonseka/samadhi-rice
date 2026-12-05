import Link from "next/link";
import { prisma } from "@/lib/db";
import { getSettings } from "@/lib/services/settings.service";
import ProductHomepageRow from "@/components/admin/ProductHomepageRow";
import SectionToggleRow from "@/components/admin/SectionToggleRow";

export const dynamic = "force-dynamic";

export default async function AdminHomepageEditor() {
  const [settings, products] = await Promise.all([
    getSettings(),
    prisma.product.findMany({
      orderBy: [{ featured: "desc" }, { hotDeal: "desc" }, { name: "asc" }],
    }),
  ]);

  const featuredCount = products.filter((p) => p.featured).length;
  const offerCount = products.filter((p) => p.hotDeal || p.discountPercent > 0).length;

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

      {/* products */}
      <section className="mb-8">
        <div className="mb-3 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="font-display text-2xl text-husk">Products on the homepage</h2>
            <p className="text-sm text-husk-soft">
              <strong className="text-husk">{featuredCount}</strong> in Most popular ·{" "}
              <strong className="text-husk">{offerCount}</strong> in On offer · everything else shows under More rice
            </p>
          </div>
          <Link
            href="/admin/products/new"
            className="rounded-full bg-paddy-800 px-4 py-2 text-sm font-medium text-rice-50 hover:bg-paddy-900"
          >
            + New product
          </Link>
        </div>
        <ul className="space-y-2.5">
          {products.map((p) => (
            <ProductHomepageRow
              key={p.id}
              product={{
                id: p.id,
                slug: p.slug,
                name: p.name,
                pricePerKg: p.pricePerKg,
                featured: p.featured,
                hotDeal: p.hotDeal,
                grainMid: p.grainMid,
                stockKg: p.stockKg,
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
            description="Popular products grid right below the hero."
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
