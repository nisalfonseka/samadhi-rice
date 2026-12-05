"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import Logo from "@/components/ui/Logo";
import SignOutButton from "@/components/auth/SignOutButton";
import { cn } from "@/lib/utils";

const NAV = [
  { label: "Overview", href: "/admin", exact: true, icon: "M4 13h6V4H4v9Zm0 7h6v-5H4v5Zm10 0h6V11h-6v9Zm0-16v5h6V4h-6Z" },
  { label: "Orders", href: "/admin/orders", icon: "M6 2h9l5 5v13a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V3a1 1 0 0 1 1-1Zm8 1v5h5M8 13h8M8 17h6" },
  { label: "Products", href: "/admin/products", icon: "M3 7l9-4 9 4-9 4-9-4Zm0 5l9 4 9-4M3 17l9 4 9-4" },
  { label: "Categories", href: "/admin/categories", icon: "M4 5h7v6H4zM13 5h7v6h-7zM4 13h7v6H4zM13 13h7v6h-7z" },
  { label: "Customers", href: "/admin/customers", icon: "M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm-7 9c0-3.9 3.1-7 7-7s7 3.1 7 7M17 11a3 3 0 1 0 0-6M22 20c0-3-1.6-5.5-4-6.3" },
  { label: "Analytics", href: "/admin/analytics", icon: "M4 19V5M4 19h16M8 16V9M12 16v-4M16 16V7M20 16v-2" },
  { label: "Homepage", href: "/admin/homepage", icon: "M3 11 12 3l9 8M5 9.5V20a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V9.5" },
  { label: "SMS", href: "/admin/sms", icon: "M21 12a8 8 0 0 1-11.6 7.1L4 21l1.9-5.4A8 8 0 1 1 21 12ZM8.5 12h.01M12 12h.01M15.5 12h.01" },
  { label: "Reviews", href: "/admin/reviews", icon: "M12 3l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9 6.8 19.6l1-5.8L3.5 9.7l5.9-.9z" },
  { label: "Blog", href: "/admin/blog", icon: "M4 4h12l4 4v12H4ZM16 4v4h4M7 12h10M7 16h7M7 8h5" },
  { label: "Assistant", href: "/admin/assistant", icon: "M12 3a7 7 0 0 0-7 7v3l-2 3h18l-2-3v-3a7 7 0 0 0-7-7Zm-3 14a3 3 0 0 0 6 0" },
  { label: "Settings", href: "/admin/settings", icon: "M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Zm8-3a8 8 0 0 0-.1-1.3l2-1.6-2-3.4-2.4 1a8 8 0 0 0-2.2-1.3L13 2h-4l-.3 2.6A8 8 0 0 0 6.5 6l-2.4-1-2 3.4 2 1.6A8 8 0 0 0 4 12c0 .4 0 .9.1 1.3l-2 1.6 2 3.4 2.4-1c.7.5 1.4 1 2.2 1.3L9 22h4l.3-2.6c.8-.3 1.5-.7 2.2-1.3l2.4 1 2-3.4-2-1.6c.1-.4.1-.9.1-1.3Z" },
];

export default function AdminSidebar({ user, openOrders = 0 }: { user: string; openOrders?: number }) {
  const pathname = usePathname();
  const isActive = (href: string, exact?: boolean) =>
    exact ? pathname === href : pathname.startsWith(href);

  return (
    <aside className="fixed inset-x-0 top-0 z-40 border-b border-husk/10 bg-white lg:inset-y-0 lg:right-auto lg:flex lg:w-60 lg:flex-col lg:border-b-0 lg:border-r">
      {/* mobile: one row · desktop: header / scrollable nav / pinned footer */}
      <div className="flex h-16 shrink-0 items-center justify-between gap-3 px-4 lg:h-auto lg:border-b lg:border-husk/10 lg:px-5 lg:py-4">
        <Link href="/admin" className="flex items-center gap-2">
          <Logo />
        </Link>
        <span className="hidden rounded-md bg-husk/5 px-1.5 py-0.5 text-[0.65rem] font-semibold uppercase tracking-wider text-husk-soft lg:inline">
          Admin
        </span>
        <div className="lg:hidden">
          <SignOutButton className="rounded-full border border-husk/15 px-3 py-1.5 text-xs font-medium text-husk" />
        </div>
      </div>

      <nav
        aria-label="Admin"
        className="no-scrollbar flex items-center gap-1 overflow-x-auto border-t border-husk/10 px-3 py-2 lg:min-h-0 lg:flex-1 lg:flex-col lg:items-stretch lg:gap-0.5 lg:overflow-y-auto lg:overflow-x-hidden lg:border-t-0 lg:py-3"
      >
        {NAV.map((item) => {
          const active = isActive(item.href, item.exact);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex shrink-0 items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                active ? "bg-paddy-900 text-white" : "text-husk-soft hover:bg-husk/5 hover:text-husk",
              )}
            >
              <svg viewBox="0 0 24 24" className="h-[1.1rem] w-[1.1rem] shrink-0" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                <path d={item.icon} />
              </svg>
              <span>{item.label}</span>
              {item.href === "/admin/orders" && openOrders > 0 && (
                <span
                  className={cn(
                    "ml-auto rounded-full px-1.5 text-xs tabular-nums",
                    active ? "bg-white/20 text-white" : "bg-amber-100 text-amber-900",
                  )}
                >
                  {openOrders}
                </span>
              )}
            </Link>
          );
        })}
      </nav>

      {/* desktop footer — pinned, never pushed off-screen */}
      <div className="hidden shrink-0 border-t border-husk/10 px-4 py-4 lg:block">
        <p className="mb-3 truncate text-xs text-husk-soft">
          Signed in as <span className="font-medium text-husk">{user}</span>
        </p>
        <div className="grid grid-cols-2 gap-2">
          <Link
            href="/"
            className="rounded-full border border-husk/15 px-3 py-2 text-center text-sm font-medium text-husk transition-colors hover:border-paddy-900"
          >
            View store
          </Link>
          <SignOutButton className="w-full rounded-full border border-husk/15 px-3 py-2 text-center text-sm font-medium text-husk transition-colors hover:border-paddy-900" />
        </div>
      </div>
    </aside>
  );
}
