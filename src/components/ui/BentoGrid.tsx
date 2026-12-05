import Link from "next/link";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/*
  Bento grid — a 6-column grid on desktop that collapses to 2 on tablet and
  1 on phones. Cards pick their footprint with `span`; rows size to content
  with a sensible minimum so tiles of different weight still line up.
*/

export function BentoGrid({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div
      className={cn(
        "grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 lg:auto-rows-[minmax(13rem,auto)] lg:grid-cols-6",
        className,
      )}
    >
      {children}
    </div>
  );
}

const SPANS = {
  /** 1/3 width */
  sm: "lg:col-span-2",
  /** 1/2 width */
  md: "lg:col-span-3",
  /** 2/3 width */
  lg: "lg:col-span-4",
  /** full width */
  full: "sm:col-span-2 lg:col-span-6",
} as const;

const TONES = {
  paper: "bg-white text-husk border border-husk/10",
  sand: "bg-rice-100 text-husk border border-husk/5",
  ink: "bg-paddy-900 text-rice-50",
  field: "bg-paddy-800 text-rice-50",
} as const;

export function BentoCard({
  span = "sm",
  tall = false,
  tone = "paper",
  href,
  className,
  children,
}: {
  span?: keyof typeof SPANS;
  /** take two rows on desktop */
  tall?: boolean;
  tone?: keyof typeof TONES;
  href?: string;
  className?: string;
  children: ReactNode;
}) {
  const cls = cn(
    "group relative flex flex-col overflow-hidden rounded-3xl p-6 sm:p-7",
    SPANS[span],
    tall && "lg:row-span-2",
    TONES[tone],
    href && "transition-[transform,box-shadow] duration-200 hover:-translate-y-0.5 hover:shadow-[0_18px_40px_-28px_rgba(34,31,23,0.45)]",
    className,
  );
  if (href) {
    return (
      <Link href={href} className={cls}>
        {children}
      </Link>
    );
  }
  return <div className={cls}>{children}</div>;
}
