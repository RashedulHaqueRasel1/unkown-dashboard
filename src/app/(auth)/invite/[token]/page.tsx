import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AuthShell } from "@/components/auth/AuthShell";
import { InviteForm } from "@/components/auth/InviteForm";
import { Icon } from "@/components/ui";
import { getInvite } from "@/lib/api/staff-data";
import { currentPortal } from "@/lib/auth/current-portal";
import { kindFor } from "@/lib/auth/portal";

export const metadata: Metadata = { title: "Accept your invite" };

/** The link in an invite email (flow F3, A7). */
export default function InvitePage({ params }: PageProps<"/invite/[token]">) {
  return (
    <Suspense fallback={null}>
      <InviteScreen params={params} />
    </Suspense>
  );
}

async function InviteScreen({ params }: { params: PageProps<"/invite/[token]">["params"] }) {
  const { token } = await params;
  const [portal, res] = await Promise.all([currentPortal(), getInvite(token)]);

  if (!res.ok) {
    const { title, message } =
      res.error.code === "invite_expired"
        ? { title: "This invite has expired", message: "Invites last 7 days. Ask for a new one." }
        : res.error.code === "invite_not_found"
          ? { title: "This invite link isn't valid", message: "It may have been used already. Ask for a new one." }
          : { title: "We can't open this invite", message: res.error.message };
    return (
      <AuthShell portal={portal}>
        <InviteProblem title={title} message={message} />
      </AuthShell>
    );
  }

  if (res.data.kind !== kindFor(portal)) {
    return (
      <AuthShell portal={portal}>
        <InviteProblem
          title="Open this invite on the right address"
          message={`This invite is for the ${res.data.kind === "admin" ? "admin console" : "company portal"}. Use the link exactly as it is in the email.`}
        />
      </AuthShell>
    );
  }

  return (
    <AuthShell portal={portal}>
      <InviteForm token={token} invite={res.data} />
    </AuthShell>
  );
}

function InviteProblem({ title, message }: { title: string; message: string }) {
  return (
    <div role="alert">
      <span className="flex size-12 items-center justify-center rounded-xl border border-caution-700/20 bg-caution-50 text-caution-700">
        <Icon name="alert" className="size-6" />
      </span>
      <h1 className="mt-4 text-2xl font-semibold">{title}</h1>
      <p className="mt-2 text-[15px] text-ink-500">{message}</p>
      <Link href="/login" className="mt-6 inline-flex h-11 items-center text-sm font-semibold text-ink-900 underline decoration-lime-500 decoration-2 underline-offset-4">
        Go to sign in
      </Link>
    </div>
  );
}
