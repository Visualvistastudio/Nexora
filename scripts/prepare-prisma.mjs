import fs from "fs";
import path from "path";
import { execSync } from "child_process";

const generateOnly = process.argv.includes("--generate-only");
const schemaPath = path.join(process.cwd(), "prisma", "schema.prisma");
const generatedClientPath = path.join(
  process.cwd(),
  "node_modules",
  ".prisma",
  "client",
  "index.js"
);
const dbUrl = process.env.DATABASE_URL?.trim() || "";
const isPostgres =
  dbUrl.startsWith("postgres://") || dbUrl.startsWith("postgresql://");

let providerChanged = false;

if (fs.existsSync(schemaPath)) {
  const original = fs.readFileSync(schemaPath, "utf8");
  const targetProvider = isPostgres ? "postgresql" : "sqlite";
  const updated = original.replace(
    /provider\s*=\s*"(sqlite|postgresql)"/,
    `provider = "${targetProvider}"`
  );
  if (updated !== original) {
    fs.writeFileSync(schemaPath, updated, "utf8");
    providerChanged = true;
    console.log(`[prepare-prisma] Configured provider = "${targetProvider}"`);
  }
}

try {
  execSync("npx prisma generate", { stdio: "inherit" });
} catch (err) {
  if (!providerChanged && fs.existsSync(generatedClientPath)) {
    console.warn(
      "[prepare-prisma] Prisma client already exists (skipping regenerate while engine file is locked)."
    );
  } else {
    throw err;
  }
}

if (!generateOnly && isPostgres) {
  try {
    console.log("[prepare-prisma] Pushing schema to PostgreSQL...");
    execSync("npx prisma db push --skip-generate", { stdio: "inherit" });
  } catch (err) {
    console.warn(
      "[prepare-prisma] Warning: prisma db push failed during build; app will fall back safely until database is reachable.",
      err instanceof Error ? err.message : ""
    );
  }
}
