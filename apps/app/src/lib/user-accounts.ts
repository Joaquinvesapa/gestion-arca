import { parseArgs } from "node:util";

/**
 * Better Auth requires a unique email per user, but accounts are created by an
 * operator with a username only. Until a user configures a real address, the
 * account gets `<username>@users.invalid`: `.invalid` is reserved (RFC 2606),
 * so it can never receive mail.
 */
export const PLACEHOLDER_EMAIL_DOMAIN = "users.invalid";

export const USERNAME_MIN_LENGTH = 3;
export const USERNAME_MAX_LENGTH = 30;
// Better Auth's default allows [a-zA-Z0-9_.]; hyphens are added for names
// like "estudio-perez". Every character stays valid in an email local part.
const USERNAME_PATTERN = /^[a-zA-Z0-9_.-]+$/;

/** Character rule only; Better Auth's username plugin enforces the length. */
export function isUsernameAllowed(username: string): boolean {
  return USERNAME_PATTERN.test(username);
}

/** Returns a user-facing error, or null when the username is acceptable. */
export function validateUsername(username: string): string | null {
  if (username.length < USERNAME_MIN_LENGTH || username.length > USERNAME_MAX_LENGTH) {
    return `El usuario debe tener entre ${USERNAME_MIN_LENGTH} y ${USERNAME_MAX_LENGTH} caracteres`;
  }
  if (!isUsernameAllowed(username)) {
    return "El usuario solo puede tener letras, números, puntos, guiones y guiones bajos";
  }
  return null;
}

export function placeholderEmail(username: string): string {
  return `${username.toLowerCase()}@${PLACEHOLDER_EMAIL_DOMAIN}`;
}

export interface CreateUserArgs {
  username: string;
  name: string;
}

/** Parses `--username <u> [--name <display name>]` for the user:create script. */
export function parseCreateUserArgs(argv: readonly string[]): CreateUserArgs {
  const { values, tokens } = parseArgs({
    args: [...argv],
    options: { username: { type: "string" }, name: { type: "string" } },
    strict: false,
    allowPositionals: true,
    tokens: true,
  });
  for (const token of tokens) {
    if (token.kind === "positional") throw new Error(`Argumento inesperado: ${token.value}`);
    if (token.kind === "option" && token.name !== "username" && token.name !== "name") {
      throw new Error(`Opción desconocida: ${token.rawName}`);
    }
  }
  const username = typeof values.username === "string" ? values.username.trim() : "";
  if (!username) throw new Error("Falta --username");
  const name = typeof values.name === "string" ? values.name.trim() : "";
  return { username, name: name || username };
}

export interface PasswordLimits {
  minLength: number;
  maxLength: number;
}

/** Returns a user-facing error, or null when the new password is acceptable. */
export function validateNewPassword(
  password: string,
  confirmation: string,
  { minLength, maxLength }: PasswordLimits,
): string | null {
  if (password.length < minLength) {
    return `La contraseña debe tener al menos ${minLength} caracteres`;
  }
  if (password.length > maxLength) {
    return `La contraseña puede tener como máximo ${maxLength} caracteres`;
  }
  if (password !== confirmation) return "Las contraseñas no coinciden";
  return null;
}
