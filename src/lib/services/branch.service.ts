import { prisma } from "@/lib/db";
import { unstable_cache } from "next/cache";

const getCachedBranches = unstable_cache(
  async () => prisma.branch.findMany({ orderBy: { position: "asc" } }),
  ["branches-v1"],
  { revalidate: 60, tags: ["branches"] },
);

export async function getBranches() {
  try {
    return await getCachedBranches();
  } catch (err) {
    // Keep shared layouts renderable during a brief database outage without
    // storing the empty fallback in Next.js' data cache.
    console.error("getBranches: database unavailable, using empty list", err);
    return [];
  }
}
