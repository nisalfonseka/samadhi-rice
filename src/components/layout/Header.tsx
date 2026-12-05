"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import Logo from "@/components/ui/Logo";
import { useCart } from "@/providers/CartProvider";
import { useWishlist } from "@/providers/WishlistProvider";
import { useSearch } from "@/providers/SearchProvider";
import { NAV_LINKS } from "@/lib/data";
import { cn } from "@/lib/utils";

/* ------------------------------------------------------------ icons ------ */
const Icon = {
  Search: (p: { className?: string }) => (
    <svg viewBox="0 0 24 24" fill="none" className={p.className} aria-hidden>
      <circle cx="11" cy="11" r="7" stroke="currentColor" strokeWidth="1.6" />
      <path d="m20 20-3.2-3.2" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  ),
  User: (p: { className?: string }) => (
    <svg viewBox="0 0 24 24" fill="none" className={p.className} aria-hidden>
      <circle cx="12" cy="8" r="3.4" stroke="currentColor" strokeWidth="1.6" />
      <path d="M5.5 19.5c1.2-3.4 4-5 6.5-5s5.3 1.6 6.5 5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  ),
  Bag: (p: { className?: string }) => (
    <svg viewBox="0 0 24 24" fill="none" className={p.className} aria-hidden>
      <path d="M6 8h12l-1 11.5a1.5 1.5 0 0 1-1.5 1.4H8.5A1.5 1.5 0 0 1 7 19.5L6 8Z" stroke="currentColor" strokeWidth="1.6" />
      <path d="M9 8.5V7a3 3 0 0 1 6 0v1.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  ),
  Menu: (p: { className?: string }) => (
    <svg viewBox="0 0 24 24" fill="none" className={p.className} aria-hidden>
      <path d="M4 7h16M4 12h16M4 17h10" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
    </svg>
  ),
  Close: (p: { className?: string }) => (
    <svg viewBox="0 0 24 24" fill="none" className={p.className} aria-hidden>
      <path d="M6 6l12 12M18 6 6 18" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
    </svg>
  ),
  Phone: (p: { className?: string }) => (
    <svg viewBox="0 0 24 24" fill="none" className={p.className} aria-hidden>
      <path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2Z" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ),
  MapPin: (p: { className?: string }) => (
    <svg viewBox="0 0 24 24" fill="none" className={p.className} aria-hidden>
      <path d="M12 21C12 21 5 13.5 5 9a7 7 0 1 1 14 0c0 4.5-7 12-7 12Z" stroke="currentColor" strokeWidth="1.5" />
      <circle cx="12" cy="9" r="2.5" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  ),
  Heart: (p: { className?: string }) => (
    <svg viewBox="0 0 20 20" fill="none" className={p.className} aria-hidden>
      <path
        d="M10 17.5s-7-4.5-7-9a3.5 3.5 0 0 1 7 0 3.5 3.5 0 0 1 7 0c0 4.5-7 9-7 9Z"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
    </svg>
  ),
};

export default function Header({ hotline }: { hotline?: string }) {
  const { count, lastAddedAt, openCart } = useCart();
  const { count: wishlistCount, openWishlist } = useWishlist();
  const { openSearch } = useSearch();
  const pathname = usePathname();
  const [overHero, setOverHero] = useState(pathname === "/");
  const [compact, setCompact] = useState(false);
  const [open, setOpen] = useState(false);
  const [bump, setBump] = useState(false);
  const [hydrated, setHydrated] = useState(false);
  const firstAdd = useRef(true);

  // Enable transitions only after the first paint so CSS doesn't animate
  // from "no styles" to "styled", which flashes the opaque header colours.
  useEffect(() => {
    const id = requestAnimationFrame(() => setHydrated(true));
    return () => cancelAnimationFrame(id);
  }, []);

  // colour theme: transparent + light text while over the dark hero.
  // Synchronously check hero visibility on mount to avoid a cream flash
  // when the browser restores scroll position on refresh.
  useEffect(() => {
    const hero = document.getElementById("site-hero");
    if (!hero) {
      queueMicrotask(() => setOverHero(false));
      return;
    }

    // Immediate sync check — prevents flash before observer fires
    const rect = hero.getBoundingClientRect();
    const headerH = 72;
    queueMicrotask(() => setOverHero(rect.bottom > headerH && rect.top < window.innerHeight));

    const obs = new IntersectionObserver(
      ([entry]) => setOverHero(entry.isIntersecting),
      { rootMargin: "-72px 0px 0px 0px", threshold: 0 },
    );
    obs.observe(hero);
    return () => obs.disconnect();
  }, [pathname]);

  // shrink on scroll
  useEffect(() => {
    let raf = 0;
    const onScroll = () => {
      if (raf) return;
      raf = requestAnimationFrame(() => {
        const y = window.scrollY;
        setCompact(y > 40);
        raf = 0;
      });
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);

  // bump the cart badge whenever something is added
  useEffect(() => {
    if (firstAdd.current) {
      firstAdd.current = false;
      return;
    }
    setBump(true);
    const t = setTimeout(() => setBump(false), 600);
    return () => clearTimeout(t);
  }, [lastAddedAt]);

  // lock scroll while the mobile menu is open
  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  const light = overHero && !open;

  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname.startsWith(href);

  return (
    /* z-[55] keeps the bar above FloatingActions (z-50) — and, since the mobile
       overlay is a low-z child, the bar stays visible while the menu is open. */
    <header className="fixed inset-x-0 top-0 z-[55]">
      {/* ── top utility bar ── */}
      <div
        className={cn(
          "relative z-10 overflow-hidden",
          hydrated ? "transition-[height,opacity,background-color] duration-500" : "",
          light ? "bg-transparent text-rice-100" : "bg-paddy-900 text-rice-100",
          compact ? "h-0 opacity-0" : "h-9 opacity-100 border-b border-white/10",
        )}
      >
        <div className="mx-auto flex h-9 max-w-7xl items-center justify-between px-4 sm:px-8">

          {/* left — hotline */}
          {hotline ? (
            <a
              href={`tel:${hotline}`}
              className="flex shrink-0 items-center gap-1.5 text-[0.72rem] text-rice-100/80 transition-colors hover:text-white"
            >
              <Icon.Phone className="h-3 w-3" />
              {hotline}
            </a>
          ) : (
            <span />
          )}

          {/* right — Our Branches */}
          <Link
            href="/branches"
            className={cn(
              "flex shrink-0 items-center gap-1.5 text-[0.72rem] font-medium transition-colors hover:text-white",
              isActive("/branches") ? "text-white" : "text-rice-100/75",
            )}
          >
            <Icon.MapPin className="h-3 w-3" />
            Our Branches
          </Link>
        </div>
      </div>

      {/* ── main bar ── */}
      <div
        className={cn(
          "relative z-10",
          hydrated ? "transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]" : "",
          light
            ? "bg-transparent text-rice-50"
            : "border-b border-husk/10 bg-rice-50/95 text-husk backdrop-blur-md",
        )}
      >
        <div
          className={cn(
            "relative mx-auto flex max-w-7xl items-center justify-between gap-6 px-4 transition-all duration-500 sm:px-8",
            compact ? "h-14 sm:h-16" : "h-16 sm:h-20",
          )}
        >
          {/* mobile-only — the menu toggle anchors the left of the centred logo */}
          <div className="flex items-center lg:hidden">
            <button
              aria-label={open ? "Close menu" : "Open menu"}
              aria-expanded={open}
              onClick={() => setOpen((o) => !o)}
              className="-ml-1.5 rounded-full p-2.5 transition-colors hover:bg-current/[0.08]"
            >
              {open ? <Icon.Close className="h-[1.3rem] w-[1.3rem]" /> : <Icon.Menu className="h-[1.3rem] w-[1.3rem]" />}
            </button>
          </div>

          <Link
            href="/"
            aria-label="SamadhiRice.lk home"
            className="absolute left-1/2 top-1/2 z-10 -translate-x-1/2 -translate-y-1/2 lg:static lg:left-auto lg:top-auto lg:translate-x-0 lg:translate-y-0"
          >
            <Logo
              className="[&_img]:h-9 [&_img]:w-9 sm:[&_img]:h-10 sm:[&_img]:w-10"
              textClassName="hidden lg:inline"
            />
          </Link>

          {/* desktop nav */}
          <nav className="hidden items-center gap-9 lg:flex">
            {NAV_LINKS.map((l) => {
              const active = isActive(l.href);
              return (
                <Link
                  key={l.href}
                  href={l.href}
                  className={cn(
                    "group relative py-1 text-[0.92rem] font-medium transition-opacity duration-200",
                    active ? "" : "opacity-75 hover:opacity-100",
                  )}
                >
                  {l.label}
                  {/* underline — always visible when active, animates in on hover */}
                  <span
                    className={cn(
                      "pointer-events-none absolute -bottom-0.5 left-0 h-px bg-current transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]",
                      active ? "w-full" : "w-0 group-hover:w-full",
                    )}
                  />
                </Link>
              );
            })}

            <Link
              href="/rice-finder"
              className={cn(
                "rounded-full border px-4 py-1.5 text-[0.92rem] font-medium transition-colors",
                light ? "border-white/40 hover:border-white" : "border-husk/20 hover:border-paddy-900",
                isActive("/rice-finder") && (light ? "border-white" : "border-paddy-900"),
              )}
            >
              Rice Finder
            </Link>
          </nav>

          {/* actions */}
          <div className="flex items-center gap-0.5 sm:gap-1.5">
            <button
              onClick={() => openSearch()}
              aria-label="Search products (⌘K)"
              title="Search (⌘K)"
              className="hidden rounded-full p-2.5 transition-colors hover:bg-current/[0.08] lg:inline-flex"
            >
              <Icon.Search className="h-[1.15rem] w-[1.15rem]" />
            </button>
            <Link
              href="/account"
              aria-label="Account"
              className="hidden rounded-full p-2.5 transition-colors hover:bg-current/[0.08] lg:inline-flex"
            >
              <Icon.User className="h-[1.15rem] w-[1.15rem]" />
            </Link>
            {/* wishlist lives in the mobile bottom nav — desktop keeps it here */}
            <button
              onClick={openWishlist}
              aria-label={`Open wishlist, ${wishlistCount} items`}
              className="relative hidden rounded-full p-2.5 transition-colors hover:bg-current/[0.08] lg:inline-flex"
            >
              <Icon.Heart className="h-[1.15rem] w-[1.15rem]" />
              <span
                className={cn(
                  "absolute -right-0 -top-0 grid h-[1.15rem] min-w-[1.15rem] place-items-center rounded-full bg-paddy-900 px-1 text-[0.65rem] font-semibold text-white transition-transform duration-300",
                  wishlistCount > 0 ? "scale-100" : "scale-0",
                )}
              >
                {wishlistCount}
              </span>
            </button>
            <button
              onClick={openCart}
              aria-label={`Open cart, ${count} items`}
              className="relative -mr-1.5 rounded-full p-2.5 transition-colors hover:bg-current/[0.08] lg:mr-0"
            >
              <Icon.Bag className="h-[1.3rem] w-[1.3rem] lg:h-[1.15rem] lg:w-[1.15rem]" />
              <span
                className={cn(
                  "absolute -right-0 -top-0 grid h-[1.15rem] min-w-[1.15rem] place-items-center rounded-full bg-paddy-900 px-1 text-[0.65rem] font-semibold text-white transition-transform duration-300",
                  count > 0 ? "scale-100" : "scale-0",
                  bump && "animate-[bump_0.55s_cubic-bezier(0.16,1,0.3,1)]",
                )}
              >
                {count}
              </span>
            </button>
          </div>
        </div>

      </div>

      {/* ── mobile overlay menu ──
          z-0 sits *below* the bars' z-10, so the header stays visible and usable
          while the menu is open; the header's own z-[55] still lifts the whole
          thing above page content and the floating actions. */}
      <div
        className={cn(
          "fixed inset-0 z-0 origin-top transition-opacity duration-400 ease-[cubic-bezier(0.16,1,0.3,1)] lg:hidden",
          open ? "pointer-events-auto opacity-100" : "pointer-events-none opacity-0",
        )}
      >
        <div className="bg-paper flex h-full flex-col overflow-y-auto px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-[6.25rem]">
          <nav className="flex flex-1 flex-col justify-center">
            {[...NAV_LINKS, { label: "Our Branches", href: "/branches" }].map((l, i) => {
              const active = isActive(l.href);
              return (
                <Link
                  key={l.href}
                  href={l.href}
                  onClick={() => setOpen(false)}
                  className={cn(
                    "flex items-baseline gap-2.5 border-b border-husk/10 py-3 text-xl font-medium tracking-tight transition-all duration-500",
                    active ? "text-husk" : "text-husk/80",
                    open ? "translate-y-0 opacity-100" : "translate-y-3 opacity-0",
                  )}
                  style={{ transitionDelay: open ? `${90 + i * 55}ms` : "0ms" }}
                >
                  {l.label}
                </Link>
              );
            })}

            <Link
              href="/rice-finder"
              onClick={() => setOpen(false)}
              className={cn(
                "mt-5 inline-flex self-start rounded-full border border-husk/20 px-4 py-2 text-sm font-medium text-husk transition-all duration-500",
                open ? "translate-y-0 opacity-100" : "translate-y-3 opacity-0"
              )}
              style={{ transitionDelay: open ? `${90 + (NAV_LINKS.length + 1) * 55}ms` : "0ms" }}
            >
              Rice Finder
            </Link>
          </nav>
          <div className="mt-6 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[0.78rem] text-husk-soft">
            {hotline && (
              <>
                <a href={`tel:${hotline}`} className="flex items-center gap-1.5 hover:text-paddy-700">
                  <Icon.Phone className="h-3 w-3" />
                  {hotline}
                </a>
                <span className="opacity-30">·</span>
              </>
            )}
            <button onClick={() => { setOpen(false); openSearch(); }}>Search</button>
            <span className="opacity-30">·</span>
            <Link href="/account" onClick={() => setOpen(false)}>Account</Link>
            <span className="opacity-30">·</span>
            <button onClick={() => { setOpen(false); openCart(); }}>Cart ({count})</button>
          </div>
        </div>
      </div>
    </header>
  );
}
