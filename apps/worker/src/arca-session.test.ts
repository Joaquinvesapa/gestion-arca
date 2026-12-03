import { randomBytes } from "node:crypto";

import { encryptSecret } from "@gestion-arca/crypto";
import { describe, expect, it } from "vitest";

import {
  ARCA_SESSION_TTL_MS,
  openArcaSession,
  sealArcaSession,
  type ArcaStorageState,
} from "./arca-session.ts";

const key = randomBytes(32);
const state: ArcaStorageState = {
  cookies: [
    {
      name: "AFIPSID",
      value: "secret-cookie",
      domain: "portalcf.cloud.afip.gob.ar",
      path: "/",
      expires: -1,
      httpOnly: true,
      secure: true,
      sameSite: "Lax",
    },
  ],
  origins: [],
};
const savedAt = new Date("2026-12-03T10:00:00Z");

describe("ARCA session store", () => {
  it("round-trips a fresh session without storing it in clear", () => {
    const sessionCiphertext = sealArcaSession(state, key, "client-1");
    expect(sessionCiphertext).not.toContain("secret-cookie");
    expect(
      openArcaSession({ sessionCiphertext, sessionSavedAt: savedAt }, key, "client-1", savedAt),
    ).toEqual(state);
  });

  it("expires 12 h after the login", () => {
    const sessionCiphertext = sealArcaSession(state, key, "client-1");
    const almost = new Date(savedAt.getTime() + ARCA_SESSION_TTL_MS - 1);
    const expired = new Date(savedAt.getTime() + ARCA_SESSION_TTL_MS);
    expect(
      openArcaSession({ sessionCiphertext, sessionSavedAt: savedAt }, key, "client-1", almost),
    ).toBeDefined();
    expect(
      openArcaSession({ sessionCiphertext, sessionSavedAt: savedAt }, key, "client-1", expired),
    ).toBeUndefined();
  });

  it("does not open another client's session", () => {
    const sessionCiphertext = sealArcaSession(state, key, "client-1");
    expect(
      openArcaSession({ sessionCiphertext, sessionSavedAt: savedAt }, key, "client-2", savedAt),
    ).toBeUndefined();
  });

  it("does not accept the clave's ciphertext as a session", () => {
    const claveCiphertext = encryptSecret(JSON.stringify(state), key, "client-1");
    expect(
      openArcaSession(
        { sessionCiphertext: claveCiphertext, sessionSavedAt: savedAt },
        key,
        "client-1",
        savedAt,
      ),
    ).toBeUndefined();
  });

  it("ignores missing or broken sessions", () => {
    expect(
      openArcaSession({ sessionCiphertext: null, sessionSavedAt: null }, key, "c"),
    ).toBeUndefined();
    expect(
      openArcaSession(
        { sessionCiphertext: "v1.x.y.z", sessionSavedAt: savedAt },
        key,
        "c",
        savedAt,
      ),
    ).toBeUndefined();
  });
});
