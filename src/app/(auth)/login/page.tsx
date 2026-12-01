import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthShell } from "@/components/auth/AuthShell";
import { LoginForm, LoginFormWithParams } from "@/components/auth/LoginForm";
import { currentPortal } from "@/lib/auth/current-portal";

export const metadata: Metadata = { title: "Sign in" };

/** Sign-in for both portals; the address decides which (plan, section 4). */
export default function LoginPage() {
  return (
    <Suspense fallback={null}>
      <LoginScreen />
    </Suspense>
  );
}

async function LoginScreen() {
  const portal = await currentPortal();
  return (
    <AuthShell portal={portal}>
      <Suspense fallback={<LoginForm />}>
        <LoginFormWithParams />
      </Suspense>
    </AuthShell>
  );
}
