import { existsSync } from "node:fs";
import { resolve } from "node:path";

import { defineConfig } from "prisma/config";

// Local dev reads the repo-root .env; production injects real env vars.
const rootEnv = resolve(import.meta.dirname, "../../.env");
if (existsSync(rootEnv)) process.loadEnvFile(rootEnv);

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: { path: "prisma/migrations" },
  // Optional here so `prisma generate` works without a database (e.g. Docker
  // builds); migrate/studio fail fast with a clear error when it is missing.
  datasource: { url: process.env.DATABASE_URL ?? "" },
});
