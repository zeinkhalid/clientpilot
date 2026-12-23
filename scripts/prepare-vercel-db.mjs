import { copyFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import { execSync } from "node:child_process";

const cwd = process.cwd();
const devDb = join(cwd, "prisma", "dev.db");
const templateDb = join(cwd, "prisma", "template.db");

// Ensure Prisma schema is pushed into prisma/dev.db during Vercel build
process.env.DATABASE_URL = process.env.DATABASE_URL || "file:./dev.db";

console.log("[prepare-vercel-db] Generating Prisma client & creating template SQLite DB...");
execSync("npx prisma generate", { stdio: "inherit", env: process.env });
execSync("npx prisma db push --skip-generate", { stdio: "inherit", env: process.env });

if (existsSync(devDb)) {
  copyFileSync(devDb, templateDb);
  console.log("[prepare-vercel-db] Copied schema DB to prisma/template.db");
}
