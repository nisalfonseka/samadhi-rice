#!/usr/bin/env node
/*
  Brings the database schema up to date with prisma/schema.prisma.
  Runs automatically before `npm start`, so every deployment updates the
  database it is pointed at (VPS, Supabase, ...) before serving traffic.

  Safe by design:
  - `prisma db push` WITHOUT --accept-data-loss only applies changes that keep
    data (new tables, new nullable/defaulted columns, indexes). Anything that
    would drop or rewrite data is refused and logged — fix that by hand.
  - It never stops the site from starting: on any problem it logs and exits 0.

  Env:
    DATABASE_URL   the app's database (required)
    DIRECT_URL     optional; defaults to DATABASE_URL (needed when DATABASE_URL
                   is a transaction pooler such as pgbouncer)
    SKIP_DB_SYNC=1 turn this off
*/
import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import nextEnv from "@next/env";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const tag = "[db-sync]";

// read .env / .env.production / .env.local the same way `next start` does,
// so a server that keeps its settings in an env file works too
nextEnv.loadEnvConfig(root, false, { info() {}, error: console.error });

function main() {
  if (process.env.SKIP_DB_SYNC === "1") return console.log(tag, "skipped (SKIP_DB_SYNC=1)");
  if (!process.env.DATABASE_URL) return console.warn(tag, "DATABASE_URL not set — skipped");

  const bin = join(root, "node_modules", ".bin", process.platform === "win32" ? "prisma.cmd" : "prisma");
  if (!existsSync(bin)) {
    return console.warn(tag, "prisma CLI not installed (dev dependencies omitted?) — skipped");
  }

  const env = { ...process.env, DIRECT_URL: process.env.DIRECT_URL || process.env.DATABASE_URL };
  console.log(tag, "checking database schema…");
  const r = spawnSync(bin, ["db", "push", "--skip-generate"], {
    cwd: root,
    env,
    stdio: "inherit",
    timeout: 120_000,
  });

  if (r.error) return console.error(tag, "could not run prisma:", r.error.message);
  if (r.status !== 0) {
    return console.error(
      tag,
      "schema NOT updated (exit " + r.status + "). If Prisma said the change would lose data,",
      "apply it by hand; the site is starting with the current schema.",
    );
  }
  console.log(tag, "database schema is up to date");
}

try {
  main();
} catch (e) {
  console.error(tag, "unexpected error:", e?.message ?? e);
}
process.exit(0);
