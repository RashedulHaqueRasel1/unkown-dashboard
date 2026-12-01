"use client";

import { useRouter } from "next/navigation";
import { signOut as signOutAction } from "@/actions/auth/login";
import { useServerAction } from "@/hooks/shared/useServerAction";

/** Sign out (A4), then the sign-in page. */
export function useSignOut() {
  const router = useRouter();
  const { run, pending } = useServerAction(signOutAction);

  async function signOut() {
    await run();
    router.replace("/login");
    router.refresh();
  }

  return { signOut, pending };
}
