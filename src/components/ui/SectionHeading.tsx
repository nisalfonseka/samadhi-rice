import Link from "next/link";
import { cn } from "@/lib/utils";

export default function SectionHeading({
  kicker,
  title,
  intro,
  align = "left",
  tone = "dark",
  link,
  className,
}: {
  kicker: string;
  title: React.ReactNode;
  intro?: string;
  align?: "left" | "center";
  tone?: "dark" | "light";
  link?: { label: string; href: string };
  className?: string;
}) {
  const isLight = tone === "light";
  return (
    <div
      className={cn(
        "flex w-full gap-6",
        align === "center"
          ? "flex-col items-center text-center"
          : "flex-col items-start md:flex-row md:items-end md:justify-between",
        className,
      )}
    >
      <div className={cn("max-w-2xl", align === "center" && "mx-auto")}>
        {kicker && (
          <p className={cn("mb-3 text-sm font-medium", isLight ? "text-rice-100/70" : "text-husk-soft")}>
            {kicker}
          </p>
        )}
        <h2
          className={cn(
            "text-[clamp(1.75rem,3.6vw,2.75rem)] font-semibold tracking-tight",
            isLight ? "text-rice-50" : "text-husk",
          )}
        >
          {title}
        </h2>
        {intro && (
          <p
            className={cn(
              "mt-3 max-w-xl text-base leading-relaxed",
              isLight ? "text-rice-100/75" : "text-husk-soft",
            )}
          >
            {intro}
          </p>
        )}
      </div>

      {link && (
        <Link
          href={link.href}
          className={cn(
            "group inline-flex shrink-0 items-center gap-1.5 text-sm font-medium underline-offset-4 hover:underline",
            isLight ? "text-rice-50" : "text-husk",
          )}
        >
          {link.label}
          <span className="transition-transform duration-200 group-hover:translate-x-0.5">
            →
          </span>
        </Link>
      )}
    </div>
  );
}
