"use client";

import { Button } from "@gestion-arca/ui/components/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@gestion-arca/ui/components/card";
import { Input } from "@gestion-arca/ui/components/input";
import { Label } from "@gestion-arca/ui/components/label";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";

import { authClient } from "@/lib/auth-client";

function field(data: FormData, name: string): string {
  const value = data.get(name);
  return typeof value === "string" ? value : "";
}

function errorMessage(error: { code?: string; status: number; message?: string }): string {
  if (error.code === "INVALID_USERNAME_OR_PASSWORD") return "Usuario o contraseña incorrectos";
  if (error.status === 429) return "Demasiados intentos. Esperá un momento y volvé a probar.";
  return "No pudimos iniciar sesión. Probá de nuevo.";
}

/** Accounts are created by an operator (pnpm user:create); there is no sign-up. */
export function LoginForm() {
  const router = useRouter();
  const [pending, setPending] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    setPending(true);
    const { error } = await authClient.signIn.username({
      username: field(data, "username").trim(),
      password: field(data, "password"),
    });
    setPending(false);
    if (error) {
      toast.error(errorMessage(error));
      return;
    }
    router.replace("/");
    router.refresh();
  }

  return (
    <div className="flex w-full max-w-sm flex-col gap-8">
      <div className="flex items-center gap-3">
        <span
          aria-hidden="true"
          className="grid size-9 place-items-center rounded-xl bg-sidebar-primary font-serif text-lg text-sidebar-primary-foreground italic"
        >
          g
        </span>
        <span className="font-serif text-xl font-semibold">gestión arca</span>
      </div>
      <Card>
        <CardHeader>
          <CardTitle className="text-2xl">Ingresar</CardTitle>
          <CardDescription>Accedé con tu usuario del estudio.</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={(event) => void onSubmit(event)} className="flex flex-col gap-4">
            <div className="flex flex-col gap-2">
              <Label htmlFor="username">Usuario</Label>
              <Input
                id="username"
                name="username"
                autoComplete="username"
                autoCapitalize="none"
                spellCheck={false}
                required
              />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="password">Contraseña</Label>
              <Input
                id="password"
                name="password"
                type="password"
                autoComplete="current-password"
                required
              />
            </div>
            <Button type="submit" disabled={pending}>
              Ingresar
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
