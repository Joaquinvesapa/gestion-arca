"use client";

import { Button } from "@gestion-arca/ui/components/button";
import { Card, CardContent, CardHeader, CardTitle } from "@gestion-arca/ui/components/card";
import { Input } from "@gestion-arca/ui/components/input";
import { Label } from "@gestion-arca/ui/components/label";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";

import { authClient } from "@/lib/auth-client";

type Mode = "login" | "register";

function field(data: FormData, name: string): string {
  const value = data.get(name);
  return typeof value === "string" ? value : "";
}

export function AuthForm({ mode }: { mode: Mode }) {
  const router = useRouter();
  const [pending, setPending] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const email = field(data, "email");
    const password = field(data, "password");
    setPending(true);
    const { error } =
      mode === "login"
        ? await authClient.signIn.email({ email, password })
        : await authClient.signUp.email({ email, password, name: field(data, "name") });
    setPending(false);
    if (error) {
      toast.error(error.message ?? "No pudimos completar la operación");
      return;
    }
    router.replace("/");
    router.refresh();
  }

  return (
    <Card className="w-full max-w-sm">
      <CardHeader>
        <CardTitle>{mode === "login" ? "Ingresar" : "Crear cuenta"}</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={(event) => void onSubmit(event)} className="flex flex-col gap-4">
          {mode === "register" && (
            <div className="flex flex-col gap-2">
              <Label htmlFor="name">Nombre</Label>
              <Input id="name" name="name" autoComplete="name" required />
            </div>
          )}
          <div className="flex flex-col gap-2">
            <Label htmlFor="email">Email</Label>
            <Input id="email" name="email" type="email" autoComplete="email" required />
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="password">Contraseña</Label>
            <Input
              id="password"
              name="password"
              type="password"
              minLength={10}
              autoComplete={mode === "login" ? "current-password" : "new-password"}
              required
            />
          </div>
          <Button type="submit" disabled={pending}>
            {mode === "login" ? "Ingresar" : "Crear cuenta"}
          </Button>
          <p className="text-center text-sm text-muted-foreground">
            {mode === "login" ? (
              <Link href="/register">¿No tenés cuenta? Registrate</Link>
            ) : (
              <Link href="/login">¿Ya tenés cuenta? Ingresá</Link>
            )}
          </p>
        </form>
      </CardContent>
    </Card>
  );
}
