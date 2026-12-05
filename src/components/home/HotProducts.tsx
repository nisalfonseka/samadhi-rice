import SectionHeading from "@/components/ui/SectionHeading";
import ProductCard from "@/components/shop/ProductCard";
import type { ProductDTO } from "@/lib/services/product.service";
import { cn } from "@/lib/utils";

/**
 * A homepage product grid. Used three times in a row — popular, on offer,
 * everything else — so the page stays about the rice.
 */
export default function ProductGridSection({
  id,
  title,
  intro,
  link,
  products,
  tone = "plain",
}: {
  id: string;
  title: string;
  intro?: string;
  link?: { label: string; href: string };
  products: ProductDTO[];
  tone?: "plain" | "sand";
}) {
  if (products.length === 0) return null;

  return (
    <section id={id} className={cn("relative py-14 sm:py-20", tone === "sand" ? "bg-rice-100" : "bg-rice-50")}>
      <div className="mx-auto max-w-7xl px-4 sm:px-8">
        <SectionHeading kicker="" title={title} intro={intro} link={link} />
        <div className="mt-8 grid grid-cols-2 gap-3 min-[450px]:grid-cols-3 sm:mt-10 sm:gap-5 xl:grid-cols-4">
          {products.map((p) => (
            <ProductCard key={p.slug} product={p} />
          ))}
        </div>
      </div>
    </section>
  );
}
