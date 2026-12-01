import { randomBytes } from "node:crypto";

import { describe, expect, it } from "vitest";

import { CryptoError, decryptSecret, encryptSecret, parseKey } from "./index.ts";

const key = randomBytes(32);
const aad = "client:0193-abc";

describe("encryptSecret / decryptSecret", () => {
  it("round-trips a secret", () => {
    const payload = encryptSecret("clave-fiscal-ñ#1", key, aad);
    expect(decryptSecret(payload, key, aad)).toBe("clave-fiscal-ñ#1");
  });

  it("never contains the plaintext and uses a fresh IV each time", () => {
    const a = encryptSecret("secret", key, aad);
    const b = encryptSecret("secret", key, aad);
    expect(a).not.toContain("secret");
    expect(a).not.toBe(b);
    expect(a.startsWith("v1.")).toBe(true);
  });

  it("rejects a different associated data (payload moved to another client)", () => {
    const payload = encryptSecret("secret", key, aad);
    expect(() => decryptSecret(payload, key, "client:other")).toThrow(CryptoError);
  });

  it("rejects a different key", () => {
    const payload = encryptSecret("secret", key, aad);
    expect(() => decryptSecret(payload, randomBytes(32), aad)).toThrow("Unable to decrypt secret");
  });

  it("rejects a tampered ciphertext", () => {
    const [v, iv, tag, ct = ""] = encryptSecret("secret", key, aad).split(".");
    const flipped = Buffer.from(ct, "base64url");
    flipped[0] = (flipped[0] ?? 0) ^ 0xff;
    expect(() =>
      decryptSecret([v, iv, tag, flipped.toString("base64url")].join("."), key, aad),
    ).toThrow(CryptoError);
  });

  it("rejects a truncated auth tag", () => {
    const [v, iv, tag = "", ct] = encryptSecret("s", key, aad).split(".");
    const short = Buffer.from(tag, "base64url").subarray(0, 12).toString("base64url");
    expect(() => decryptSecret([v, iv, short, ct].join("."), key, aad)).toThrow(
      "Malformed payload",
    );
  });

  it("rejects unknown payload formats", () => {
    expect(() => decryptSecret("v2.a.b.c", key, aad)).toThrow("Unsupported payload format");
    expect(() => decryptSecret("garbage", key, aad)).toThrow("Unsupported payload format");
  });
});

describe("parseKey", () => {
  it("accepts a 32-byte base64 key", () => {
    expect(parseKey(key.toString("base64")).equals(key)).toBe(true);
  });

  it("rejects a missing or wrong-size key", () => {
    expect(() => parseKey(undefined)).toThrow("Encryption key is not set");
    expect(() => parseKey("CHANGE_ME")).toThrow("must be 32 bytes");
    expect(() => parseKey(randomBytes(16).toString("base64"))).toThrow("must be 32 bytes");
  });
});
