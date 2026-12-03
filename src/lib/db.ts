import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as {
  prisma?: PrismaClient;
};

const DEFAULT_POOL_SIZE = 5;

function getPoolSize(): number {
  const configured = process.env.DATABASE_POOL_SIZE;
  if (configured == null || configured.trim() === "") return DEFAULT_POOL_SIZE;

  const poolSize = Number(configured);
  if (!Number.isInteger(poolSize) || poolSize < 1) {
    throw new Error("DATABASE_POOL_SIZE must be a positive integer");
  }

  return poolSize;
}

function getDatasourceUrl(): string | undefined {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) return undefined;

  const url = new URL(databaseUrl);
  url.searchParams.set("connection_limit", String(getPoolSize()));
  return url.toString();
}

const datasourceUrl = getDatasourceUrl();

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    ...(datasourceUrl ? { datasourceUrl } : {}),
    log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
  });

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;
