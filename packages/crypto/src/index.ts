import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";

/**
 * AES-256-GCM encryption for secrets at rest (ARCA claves fiscales).
 *
 * Payload format: "v1.<iv>.<authTag>.<ciphertext>" (base64url parts).
 * The version prefix leaves room for key rotation. The associated data (aad)
 * binds a payload to its owner (e.g. the client id), so a ciphertext copied
 * to another row fails to decrypt.
 */

const ALGORITHM = "aes-256-gcm";
const VERSION = "v1";
const KEY_BYTES = 32;
const IV_BYTES = 12;
const TAG_BYTES = 16;

export class CryptoError extends Error {
  override name = "CryptoError";
}

export function parseKey(base64Key: string | undefined): Buffer {
  if (!base64Key) throw new CryptoError("Encryption key is not set");
  const key = Buffer.from(base64Key, "base64");
  if (key.length !== KEY_BYTES) {
    throw new CryptoError(`Encryption key must be ${KEY_BYTES} bytes (base64), got ${key.length}`);
  }
  return key;
}

/** Reads CREDENTIALS_ENCRYPTION_KEY from the environment. */
export function credentialsKeyFromEnv(): Buffer {
  return parseKey(process.env.CREDENTIALS_ENCRYPTION_KEY);
}

export function encryptSecret(plaintext: string, key: Buffer, aad: string): string {
  const iv = randomBytes(IV_BYTES);
  const cipher = createCipheriv(ALGORITHM, key, iv, { authTagLength: TAG_BYTES });
  cipher.setAAD(Buffer.from(aad, "utf8"));
  const ciphertext = Buffer.concat([cipher.update(plaintext, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return [
    VERSION,
    iv.toString("base64url"),
    tag.toString("base64url"),
    ciphertext.toString("base64url"),
  ].join(".");
}

export function decryptSecret(payload: string, key: Buffer, aad: string): string {
  const [version, ivPart, tagPart, ctPart, ...rest] = payload.split(".");
  if (
    version !== VERSION ||
    ivPart === undefined ||
    tagPart === undefined ||
    ctPart === undefined ||
    rest.length > 0
  ) {
    throw new CryptoError("Unsupported payload format");
  }
  const iv = Buffer.from(ivPart, "base64url");
  const tag = Buffer.from(tagPart, "base64url");
  if (iv.length !== IV_BYTES || tag.length !== TAG_BYTES)
    throw new CryptoError("Malformed payload");
  try {
    const decipher = createDecipheriv(ALGORITHM, key, iv, { authTagLength: TAG_BYTES });
    decipher.setAAD(Buffer.from(aad, "utf8"));
    decipher.setAuthTag(tag);
    return Buffer.concat([
      decipher.update(Buffer.from(ctPart, "base64url")),
      decipher.final(),
    ]).toString("utf8");
  } catch {
    // Never leak details: wrong key, wrong aad and tampering look the same.
    throw new CryptoError("Unable to decrypt secret");
  }
}
