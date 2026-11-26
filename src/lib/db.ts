import "server-only";

import { PrismaPg } from "@prisma/adapter-pg";

import { PrismaClient } from "@/generated/prisma/client";

const databaseState = globalThis as typeof globalThis & {
  speckhodDb?: PrismaClient;
};

export function getDatabase(): PrismaClient {
  if (databaseState.speckhodDb) {
    return databaseState.speckhodDb;
  }

  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("DATABASE_URL is required");
  }

  const adapter = new PrismaPg({
    connectionString,
    connectionTimeoutMillis: 1500,
    max: 10,
  });

  const client = new PrismaClient({ adapter });
  databaseState.speckhodDb = client;
  return client;
}
