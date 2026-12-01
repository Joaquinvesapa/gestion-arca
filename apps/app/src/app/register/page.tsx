import { AuthForm } from "@/components/auth-form";

export default function RegisterPage() {
  return (
    <main className="flex min-h-dvh items-center justify-center px-6">
      <AuthForm mode="register" />
    </main>
  );
}
