import type { ReactNode } from "react";

type RevealProps = {
  children: ReactNode;
  className?: string;
  /** kept for call-site compatibility; content no longer fades in on scroll */
  y?: number;
  delay?: number;
  stagger?: number;
};

/**
 * Formerly a scroll-triggered fade-in. Content now simply renders — fading
 * sections in on scroll delays reading and reads as template filler.
 */
export default function Reveal({ children, className }: RevealProps) {
  return <div className={className}>{children}</div>;
}
