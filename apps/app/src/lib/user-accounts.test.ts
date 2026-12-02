import { describe, expect, it } from "vitest";

import {
  isUsernameAllowed,
  parseCreateUserArgs,
  placeholderEmail,
  validateNewPassword,
  validateUsername,
} from "./user-accounts.ts";

describe("validateUsername", () => {
  it.each(["estudio-perez", "estudio_perez", "estudio.perez", "Estudio1", "abc", "a".repeat(30)])(
    "accepts %s",
    (username) => {
      expect(validateUsername(username)).toBeNull();
    },
  );

  it("rejects usernames shorter than 3 characters", () => {
    expect(validateUsername("ab")).toBe("El usuario debe tener entre 3 y 30 caracteres");
  });

  it("rejects usernames longer than 30 characters", () => {
    expect(validateUsername("a".repeat(31))).toBe("El usuario debe tener entre 3 y 30 caracteres");
  });

  it.each(["estudio perez", "estúdio", "estudio@perez", "estudio/perez"])(
    "rejects %s",
    (username) => {
      expect(validateUsername(username)).toBe(
        "El usuario solo puede tener letras, números, puntos, guiones y guiones bajos",
      );
    },
  );
});

describe("placeholderEmail", () => {
  it("builds a non-deliverable address under the reserved .invalid TLD", () => {
    expect(placeholderEmail("estudio-perez")).toBe("estudio-perez@users.invalid");
  });

  it("lowercases the username so it matches the normalized username", () => {
    expect(placeholderEmail("Estudio.Perez")).toBe("estudio.perez@users.invalid");
  });
});

describe("isUsernameAllowed (Better Auth plugin validator)", () => {
  it.each(["verify-abc.def", "Estudio_1"])("allows %s", (username) => {
    expect(isUsernameAllowed(username)).toBe(true);
  });

  it.each(["a b", "a@b", "añ", ""])("rejects %j", (username) => {
    expect(isUsernameAllowed(username)).toBe(false);
  });
});

describe("parseCreateUserArgs", () => {
  it("reads --username and --name", () => {
    expect(parseCreateUserArgs(["--username", "estudio", "--name", "Estudio Pérez"])).toEqual({
      username: "estudio",
      name: "Estudio Pérez",
    });
  });

  it("accepts --flag=value syntax", () => {
    expect(parseCreateUserArgs(["--username=estudio", "--name=Estudio"])).toEqual({
      username: "estudio",
      name: "Estudio",
    });
  });

  it("defaults the display name to the username", () => {
    expect(parseCreateUserArgs(["--username", "estudio"])).toEqual({
      username: "estudio",
      name: "estudio",
    });
  });

  it("treats a value-less --name as absent", () => {
    expect(parseCreateUserArgs(["--username", "estudio", "--name"])).toEqual({
      username: "estudio",
      name: "estudio",
    });
  });

  it("trims surrounding whitespace", () => {
    expect(parseCreateUserArgs(["--username", "  estudio ", "--name", " Estudio "])).toEqual({
      username: "estudio",
      name: "Estudio",
    });
  });

  it("fails when --username is missing", () => {
    expect(() => parseCreateUserArgs(["--name", "Estudio"])).toThrow("Falta --username");
  });

  it("fails when --username is empty", () => {
    expect(() => parseCreateUserArgs(["--username", "   "])).toThrow("Falta --username");
  });

  it("fails on unknown options", () => {
    expect(() => parseCreateUserArgs(["--username", "estudio", "--password", "x"])).toThrow(
      "Opción desconocida: --password",
    );
  });

  it("fails on positional arguments", () => {
    expect(() => parseCreateUserArgs(["estudio"])).toThrow("Argumento inesperado: estudio");
  });
});

describe("validateNewPassword", () => {
  const limits = { minLength: 10, maxLength: 128 };

  it("accepts a password within limits that matches its confirmation", () => {
    expect(validateNewPassword("una-clave-larga", "una-clave-larga", limits)).toBeNull();
  });

  it("accepts a password exactly at the minimum length", () => {
    expect(validateNewPassword("a".repeat(10), "a".repeat(10), limits)).toBeNull();
  });

  it("rejects a password shorter than the minimum", () => {
    expect(validateNewPassword("a".repeat(9), "a".repeat(9), limits)).toBe(
      "La contraseña debe tener al menos 10 caracteres",
    );
  });

  it("accepts a password exactly at the maximum length", () => {
    expect(validateNewPassword("a".repeat(128), "a".repeat(128), limits)).toBeNull();
  });

  it("rejects a password longer than the maximum", () => {
    expect(validateNewPassword("a".repeat(129), "a".repeat(129), limits)).toBe(
      "La contraseña puede tener como máximo 128 caracteres",
    );
  });

  it("rejects a confirmation that does not match", () => {
    expect(validateNewPassword("una-clave-larga", "otra-clave-larga", limits)).toBe(
      "Las contraseñas no coinciden",
    );
  });
});
