"use client";

import { useEffect, useRef } from "react";

/** Posts the signed order to PayHere as soon as the page loads. */
export default function AutoSubmitForm({
  action,
  fields,
}: {
  action: string;
  fields: Record<string, string>;
}) {
  const ref = useRef<HTMLFormElement>(null);
  const sent = useRef(false);

  useEffect(() => {
    if (sent.current) return;
    sent.current = true;
    ref.current?.submit();
  }, []);

  return (
    <form ref={ref} method="POST" action={action} className="mt-6">
      {Object.entries(fields).map(([k, v]) => (
        <input key={k} type="hidden" name={k} value={v} />
      ))}
      <button
        type="submit"
        className="w-full rounded-full bg-paddy-900 px-6 py-3 text-sm font-medium text-white transition-colors hover:bg-paddy-950"
      >
        Continue to PayHere
      </button>
      <p className="mt-2 text-xs text-husk-soft">Not moving? Tap the button above.</p>
    </form>
  );
}
