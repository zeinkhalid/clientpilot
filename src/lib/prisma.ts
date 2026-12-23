import { PrismaClient } from "@prisma/client";
import { copyFileSync, existsSync } from "node:fs";
import { join } from "node:path";

function resolveDatabaseUrl(): string {
  // On Vercel serverless functions, the bundle filesystem is read-only except /tmp.
  if (process.env.VERCEL === "1" && (!process.env.DATABASE_URL || process.env.DATABASE_URL.startsWith("file:."))) {
    const tmpDb = "/tmp/clientpilot.db";
    if (!existsSync(tmpDb)) {
      const templatePath = join(process.cwd(), "prisma", "template.db");
      if (existsSync(templatePath)) {
        copyFileSync(templatePath, tmpDb);
      }
    }
    return `file:${tmpDb}`;
  }
  return process.env.DATABASE_URL || "file:./dev.db";
}

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    datasources: {
      db: {
        url: resolveDatabaseUrl(),
      },
    },
    log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
  });

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}
