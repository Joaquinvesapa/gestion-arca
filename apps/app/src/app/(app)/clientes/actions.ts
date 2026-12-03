"use server";

import { credentialsKeyFromEnv } from "@gestion-arca/crypto";
import { revalidatePath } from "next/cache";
import { z } from "zod";

import {
  validateClientInput,
  type ClientErrors,
  type ClientWriteResult,
} from "@/lib/client-validation";
import { createClientForUser, setClientActiveForUser, updateClientForUser } from "@/lib/clients";
import { getSessionUser, profileComplete } from "@/lib/session";

export type ClientActionResult = ClientWriteResult;
export type { ClientErrors };

const SESSION_EXPIRED = "Tu sesión venció. Volvé a iniciar sesión.";
const PROFILE_INCOMPLETE = "Completá tu perfil para gestionar clientes.";
const BAD_INPUT = "No pudimos guardar el cliente. Probá de nuevo.";
const KEY_UNAVAILABLE = "No pudimos guardar la clave fiscal. Probá de nuevo más tarde.";

const fieldsSchema = z.object({
  name: z.string(),
  cuit: z.string(),
  ivaCondition: z.string(),
  clave: z.string(),
});
const createSchema = fieldsSchema;
const updateSchema = fieldsSchema.extend({
  id: z.string().min(1),
  /** True when the user chose to replace the stored clave ("Mantener la clave guardada" off). */
  changeKey: z.boolean(),
  /** "Cliente activo", saved in the same transaction as the data. */
  active: z.boolean(),
});
const toggleSchema = z.object({ id: z.string().min(1), active: z.boolean() });

/** The session user id, or the failure to return. The profile must be complete (S2). */
async function authorize(): Promise<{ userId: string } | { error: ClientWriteResult }> {
  const user = await getSessionUser();
  if (!user) return { error: { ok: false, errors: {}, formError: SESSION_EXPIRED } };
  if (!profileComplete(user)) {
    return { error: { ok: false, errors: {}, formError: PROFILE_INCOMPLETE } };
  }
  return { userId: user.id };
}

/** Reads the encryption key once. Never throws, never leaks why it failed. */
function readKey(): Buffer | null {
  try {
    return credentialsKeyFromEnv();
  } catch {
    return null;
  }
}

function revalidateClient(id: string): void {
  revalidatePath("/clientes");
  revalidatePath(`/clientes/${id}`);
  revalidatePath(`/clientes/${id}/editar`);
}

export async function createClient(raw: unknown): Promise<ClientActionResult> {
  const auth = await authorize();
  if ("error" in auth) return auth.error;

  const parsed = createSchema.safeParse(raw);
  if (!parsed.success) return { ok: false, errors: {}, formError: BAD_INPUT };
  const validation = validateClientInput(parsed.data, { mode: "create" });
  if (!validation.ok) return { ok: false, errors: validation.errors };
  const { clave, ...values } = validation.values;
  if (clave === null) return { ok: false, errors: {}, formError: BAD_INPUT };

  const key = readKey();
  if (!key) return { ok: false, errors: {}, formError: KEY_UNAVAILABLE };

  const result = await createClientForUser(auth.userId, { ...values, clave }, key);
  if (result.ok) revalidatePath("/clientes");
  return result;
}

export async function updateClient(raw: unknown): Promise<ClientActionResult> {
  const auth = await authorize();
  if ("error" in auth) return auth.error;

  const parsed = updateSchema.safeParse(raw);
  if (!parsed.success) return { ok: false, errors: {}, formError: BAD_INPUT };
  const { id, changeKey, active, ...fields } = parsed.data;
  const validation = validateClientInput(fields, { mode: "edit", changeKey });
  if (!validation.ok) return { ok: false, errors: validation.errors };

  let key: Buffer | null = null;
  if (validation.values.clave !== null) {
    key = readKey();
    if (!key) return { ok: false, errors: {}, formError: KEY_UNAVAILABLE };
  }

  const result = await updateClientForUser(auth.userId, id, { ...validation.values, active }, key);
  if (result.ok) revalidateClient(id);
  return result;
}

export async function setClientActive(raw: unknown): Promise<ClientActionResult> {
  const auth = await authorize();
  if ("error" in auth) return auth.error;

  const parsed = toggleSchema.safeParse(raw);
  if (!parsed.success) return { ok: false, errors: {}, formError: BAD_INPUT };

  const result = await setClientActiveForUser(auth.userId, parsed.data.id, parsed.data.active);
  if (result.ok) revalidateClient(parsed.data.id);
  return result;
}
