import Link from "next/link";
import Logo from "@/components/ui/Logo";
import { getSettings } from "@/lib/services/settings.service";
import { getShopIdentity } from "@/lib/services/shop-identity.service";
import { prisma } from "@/lib/db";

const COLS = [
  {
    title: "Shop",
    links: [
      { label: "All rice", href: "/shop" },
    ],
  },
  {
    title: "The Shop",
    links: [
      { label: "Our Journey", href: "/about" },
      { label: "Recipes & Blog", href: "/blog" },
      { label: "Our Branches", href: "/branches" },
      { label: "Contact", href: "/contact" },
    ],
  },
  {
    title: "Help",
    links: [
      { label: "Delivery & areas", href: "/delivery" },
      { label: "Rice Finder", href: "/rice-finder" },
      { label: "Browse all rice", href: "/shop" },
      { label: "Track your order", href: "/account" },
      { label: "Contact support", href: "/contact" },
    ],
  },
];

/* SVG paths for social icons */
const SOCIAL_PATHS = {
  facebook: "M13.5 21v-8h2.7l.4-3h-3.1V8.1c0-.9.3-1.5 1.6-1.5h1.6V4q-.9-.1-2.1-.1c-2.4 0-4 1.4-4 4v2H8v3h2.6v8z",
  instagram: "M12 7.6A4.4 4.4 0 1 0 12 16.4 4.4 4.4 0 0 0 12 7.6m0 7.2A2.8 2.8 0 1 1 12 9.2a2.8 2.8 0 0 1 0 5.6M16.9 6a1 1 0 1 0 0 2.1 1 1 0 0 0 0-2.1M20.4 8.3a5.4 5.4 0 0 0-1.5-3.7 5.4 5.4 0 0 0-3.7-1.5C13.9 3 10.1 3 8.8 3.1A5.4 5.4 0 0 0 5.1 4.6 5.4 5.4 0 0 0 3.6 8.3C3.5 9.6 3.5 13.4 3.6 14.7a5.4 5.4 0 0 0 1.5 3.7 5.4 5.4 0 0 0 3.7 1.5c1.3.1 5.1.1 6.4 0a5.4 5.4 0 0 0 3.7-1.5 5.4 5.4 0 0 0 1.5-3.7c.1-1.3.1-5.1 0-6.4m-1.9 7.8a2.8 2.8 0 0 1-1.6 1.6c-1.1.4-3.7.3-4.9.3s-3.8.1-4.9-.3a2.8 2.8 0 0 1-1.6-1.6c-.4-1.1-.3-3.7-.3-4.9s-.1-3.8.3-4.9A2.8 2.8 0 0 1 7.1 5q1.65-.45 4.9-.3c1.2 0 3.8-.1 4.9.3a2.8 2.8 0 0 1 1.6 1.6c.4 1.1.3 3.7.3 4.9s.1 3.8-.3 4.6",
  youtube: "M21.6 8.2a2.5 2.5 0 0 0-1.7-1.8C18.3 6 12 6 12 6s-6.3 0-7.9.4A2.5 2.5 0 0 0 2.4 8.2 26 26 0 0 0 2 12a26 26 0 0 0 .4 3.8 2.5 2.5 0 0 0 1.7 1.8C5.7 18 12 18 12 18s6.3 0 7.9-.4a2.5 2.5 0 0 0 1.7-1.8A26 26 0 0 0 22 12a26 26 0 0 0-.4-3.8M10 15V9l5.2 3z",
  tiktok: "M19.6 6.9a4.7 4.7 0 0 1-4.7-4.7h-3.4v13.2a2.8 2.8 0 0 1-2.8 2.6 2.8 2.8 0 0 1-2.8-2.8 2.8 2.8 0 0 1 2.8-2.8c.3 0 .5 0 .8.1V9a6.2 6.2 0 0 0-.8-.1 6.2 6.2 0 0 0-6.2 6.2 6.2 6.2 0 0 0 6.2 6.2 6.2 6.2 0 0 0 6.2-6.2V9.3a8 8 0 0 0 4.7 1.5V7.4a4.7 4.7 0 0 1-2.4-1.3l2.4.8z",
  whatsapp: "M12 3a9 9 0 0 0-7.7 13.6L3 21l4.5-1.2A9 9 0 1 0 12 3m4.1 11.8a2.5 2.5 0 0 1-1.7 1.2c-.4 0-.4.3-2.4-.5a11 11 0 0 1-4.2-3.7 4.9 4.9 0 0 1-1-2.6 2.8 2.8 0 0 1 .9-2.1.9.9 0 0 1 .7-.3h.5c.1 0 .3 0 .5.4l.7 1.6q.15.2 0 .5l-.4.4c-.1.1-.2.3-.1.5a6.5 6.5 0 0 0 1.2 1.5 5.9 5.9 0 0 0 1.7 1c.2.1.4.1.5-.1s.6-.7.7-.9.3-.2.5-.1 1.3.7 1.5.7.1.4.1.5",
};

function SocialIcon({ label, href, path }: { label: string; href: string; path: string }) {
  return (
    <a
      href={href}
      aria-label={label}
      target="_blank"
      rel="noopener noreferrer"
      className="grid h-9 w-9 place-items-center rounded-full border border-white/15 text-rice-100/80 transition-colors hover:border-white/50 hover:text-white"
    >
      <svg viewBox="0 0 24 24" className="h-[0.9rem] w-[0.9rem] sm:h-[1.05rem] sm:w-[1.05rem]" fill="currentColor" aria-hidden>
        <path d={path} />
      </svg>
    </a>
  );
}

export default async function Footer() {
  const [s, shop, categories] = await Promise.all([
    getSettings(),
    getShopIdentity(),
    prisma.category
      .findMany({ orderBy: { name: "asc" }, select: { name: true, slug: true } })
      .catch(() => []),
  ]);

  const socials = [
    s.socialFacebook && { label: "Facebook", href: s.socialFacebook, path: SOCIAL_PATHS.facebook },
    s.socialInstagram && { label: "Instagram", href: s.socialInstagram, path: SOCIAL_PATHS.instagram },
    s.socialYoutube && { label: "YouTube", href: s.socialYoutube, path: SOCIAL_PATHS.youtube },
    s.socialTiktok && { label: "TikTok", href: s.socialTiktok, path: SOCIAL_PATHS.tiktok },
    s.contactWhatsapp && {
      label: "WhatsApp",
      href: `https://wa.me/${s.contactWhatsapp}`,
      path: SOCIAL_PATHS.whatsapp,
    },
  ].filter(Boolean) as { label: string; href: string; path: string }[];

  const cols = [
    {
      title: "Shop",
      links: [
        ...categories.map((c) => ({ label: c.name, href: `/shop?category=${c.slug}` })),
        ...COLS[0].links,
      ],
    },
    ...COLS.slice(1),
  ];

  return (
    <footer className="relative z-10 bg-paddy-900 text-rice-100">
      <div className="mx-auto max-w-7xl px-4 pb-8 pt-14 sm:px-8 sm:pt-20">
        <div className="grid gap-10 lg:grid-cols-[1.3fr_2fr]">
          {/* who + where */}
          <div>
            <Logo className="text-white" />
            <address className="mt-6 space-y-1 text-sm not-italic leading-relaxed text-rice-100/75">
              <p className="font-medium text-white">{shop.branchName}</p>
              {shop.addressLines.map((l) => (
                <p key={l}>{l}</p>
              ))}
            </address>
            <div className="mt-4 space-y-1 text-sm">
              {shop.phones.map((p) => (
                <a key={p} href={`tel:${p.replace(/\s/g, "")}`} className="block tabular-nums text-white hover:underline">
                  {p}
                </a>
              ))}
              <a href={`mailto:${shop.email}`} className="block text-white hover:underline">
                {shop.email}
              </a>
            </div>
            {socials.length > 0 && (
              <div className="mt-6 flex flex-wrap gap-2">
                {socials.map((soc) => (
                  <SocialIcon key={soc.label} label={soc.label} href={soc.href} path={soc.path} />
                ))}
              </div>
            )}
          </div>

          {/* links */}
          <div className="grid grid-cols-2 gap-8 sm:grid-cols-3">
            {cols.map((col) => (
              <div key={col.title}>
                <h4 className="text-sm font-medium text-white">{col.title}</h4>
                <ul className="mt-4 space-y-2.5 text-sm">
                  {col.links.map((l) => (
                    <li key={l.href + l.label}>
                      <Link href={l.href} className="text-rice-100/65 transition-colors hover:text-white">
                        {l.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-14 flex flex-col gap-3 border-t border-white/10 pt-6 text-xs text-rice-100/55 sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} SamadhiRice.lk</p>
          <p>
            Cash on delivery{s.payhereEnabled ? " · Card payments (5% off)" : ""}
          </p>
        </div>
      </div>
    </footer>
  );
}
