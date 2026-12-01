import type { Metadata } from "next";
import { LoginForm } from "@/components/admin/login-form";

export const metadata: Metadata = { title: "Sign in" };

export default function LoginPage() {
  return (
    <main className="grid min-h-dvh place-items-center bg-bg px-4 py-12 text-text">
      <div className="w-full max-w-sm rounded-xl border border-border bg-surface p-6 sm:p-8">
        <p className="font-mono text-xs uppercase tracking-[0.2em] text-accent">Toomay admin</p>
        <h1 className="mt-2 mb-6 font-display text-2xl font-black tracking-tight">Sign in</h1>
        <LoginForm />
      </div>
    </main>
  );
}
