"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

/**
 * After PayHere sends the customer back, its server notification may land a
 * moment later. Re-check every 3s for about a minute.
 */
export default function PaymentPoller() {
  const router = useRouter();
  const [tries, setTries] = useState(0);

  useEffect(() => {
    if (tries >= 20) return;
    const t = setTimeout(() => {
      router.refresh();
      setTries((n) => n + 1);
    }, 3000);
    return () => clearTimeout(t);
  }, [tries, router]);

  return tries >= 20 ? (
    <p className="mt-3 text-sm text-husk-soft">
      This is taking longer than usual. If your card was charged, we&apos;ll confirm by SMS shortly —
      no need to pay again.
    </p>
  ) : null;
}
