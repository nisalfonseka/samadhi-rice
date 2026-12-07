import { z } from "zod";
import { prisma } from "@/lib/db";
import { rateLimit } from "@/lib/ratelimit";

/*
  Popularity counters for products.
  - click:      a product page was opened
  - impression: a product card was at least half on screen
  The browser dedupes per session (src/lib/track.ts); this route just counts.
  Bots and obvious floods are dropped so the ranking reflects real shoppers.
*/

const Body = z.object({
  type: z.enum(["click", "impression"]),
  slugs: z.array(z.string().min(1).max(120)).min(1).max(48),
});

const BOT = /bot|crawl|spider|slurp|preview|lighthouse|headless|facebookexternalhit|whatsapp/i;

export async function POST(req: Request) {
  if (BOT.test(req.headers.get("user-agent") ?? "")) return new Response(null, { status: 204 });

  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  const rl = await rateLimit(`track:${ip}`, { limit: 60, windowSec: 60 });
  if (!rl.success) return new Response(null, { status: 204 });

  let body: z.infer<typeof Body>;
  try {
    // sendBeacon posts text/plain, so read raw text rather than req.json()
    body = Body.parse(JSON.parse(await req.text()));
  } catch {
    return new Response(null, { status: 400 });
  }

  const slugs = [...new Set(body.slugs)];
  await prisma.product
    .updateMany({
      where: { slug: { in: slugs } },
      data: body.type === "click" ? { clicks: { increment: 1 } } : { impressions: { increment: 1 } },
    })
    .catch(() => null);

  return new Response(null, { status: 204 });
}
