"use client";

import { SessionProvider } from "next-auth/react";
import { CartProvider } from "@/providers/CartProvider";
import { WishlistProvider } from "@/providers/WishlistProvider";
import { SearchProvider } from "@/providers/SearchProvider";

/**
 * App-wide client providers. (Name kept for import stability — the Lenis
 * smooth-scroll it used to host was removed: scrolling is native now.)
 */
export default function SmoothScroll({ children }: { children: React.ReactNode }) {
  return (
    <SessionProvider>
      <SearchProvider>
        <CartProvider>
          <WishlistProvider>{children}</WishlistProvider>
        </CartProvider>
      </SearchProvider>
    </SessionProvider>
  );
}
