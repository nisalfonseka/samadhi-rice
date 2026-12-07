"use client";

import { useEffect } from "react";
import { trackClick } from "@/lib/track";

/** Counts one product-page open per session. Renders nothing. */
export default function TrackProductView({ slug }: { slug: string }) {
  useEffect(() => {
    trackClick(slug);
  }, [slug]);
  return null;
}
