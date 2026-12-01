import "server-only";
import { prisma } from "@gestion-arca/db";
import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { nextCookies } from "better-auth/next-js";

/** Accountant authentication: email + password, sessions stored in Postgres. */
function createAuth() {
  return betterAuth({
    database: prismaAdapter(prisma, { provider: "postgresql" }),
    emailAndPassword: {
      enabled: true,
      minPasswordLength: 10,
    },
    // nextCookies must stay last so server actions can set auth cookies.
    plugins: [nextCookies()],
  });
}

type Auth = ReturnType<typeof createAuth>;

let instance: Auth | undefined;

/**
 * Created on first use so importing this module (e.g. during `next build`)
 * needs neither DATABASE_URL nor BETTER_AUTH_SECRET.
 */
export function getAuth(): Auth {
  instance ??= createAuth();
  return instance;
}

export type Session = Auth["$Infer"]["Session"];
