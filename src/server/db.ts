import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/prisma/client";

const createClient = () =>
  new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }) });

// Next.js reloads modules in development. Keeping one client on globalThis stops it opening
// a new connection pool on every save.
const store = globalThis as unknown as { prisma?: ReturnType<typeof createClient> };

export const db = store.prisma ?? createClient();
if (process.env.NODE_ENV !== "production") store.prisma = db;
