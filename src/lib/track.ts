"use client";

/*
  Browser side of product popularity tracking. Each product is counted at most
  once per browser session for each signal, so refreshing or scrolling back up
  doesn't inflate anything. Impressions are batched into one request.
*/

type Signal = "click" | "impression";

const KEY = (t: Signal) => `sr-track-${t}`;
const pending = new Set<string>();
let timer: ReturnType<typeof setTimeout> | null = null;

function seen(type: Signal): Set<string> {
  try {
    return new Set(JSON.parse(sessionStorage.getItem(KEY(type)) ?? "[]") as string[]);
  } catch {
    return new Set();
  }
}

function remember(type: Signal, slugs: string[]) {
  try {
    const s = seen(type);
    slugs.forEach((x) => s.add(x));
    sessionStorage.setItem(KEY(type), JSON.stringify([...s].slice(-500)));
  } catch {
    /* private mode — fine, we just can't dedupe */
  }
}

function send(type: Signal, slugs: string[]) {
  if (!slugs.length) return;
  const body = JSON.stringify({ type, slugs });
  if (navigator.sendBeacon?.("/api/track", body)) return;
  fetch("/api/track", { method: "POST", body, keepalive: true }).catch(() => {});
}

function flush() {
  timer = null;
  const slugs = [...pending].slice(0, 48);
  slugs.forEach((s) => pending.delete(s));
  remember("impression", slugs);
  send("impression", slugs);
  if (pending.size) timer = setTimeout(flush, 1500);
}

export function trackImpression(slug: string) {
  if (pending.has(slug) || seen("impression").has(slug)) return;
  pending.add(slug);
  if (!timer) timer = setTimeout(flush, 1500);
}

export function trackClick(slug: string) {
  if (seen("click").has(slug)) return;
  remember("click", [slug]);
  send("click", [slug]);
}
