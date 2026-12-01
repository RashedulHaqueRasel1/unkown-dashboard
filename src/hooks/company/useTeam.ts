"use client";

import { useCallback, useState } from "react";
import { useRouter } from "next/navigation";
import { changeMemberRole, inviteMember, removeMember } from "@/actions/company/team";
import { useDialogForm } from "@/hooks/shared/useForm";
import { useServerAction } from "@/hooks/shared/useServerAction";
import { useDisclosure } from "@/hooks/ui/useUi";
import type { TeamMember, TeamRole } from "@/types/companies";

/**
 * The team screen (flow F4): invite someone, change a role, remove someone
 * (with a confirmation naming them). Errors such as "A company needs at least
 * one owner" show above the list.
 */
export function useTeam() {
  const router = useRouter();
  const invite = useDialogForm(inviteMember, { email: "", name: "", role: "member" as TeamRole });

  const { run: runRole, pending: changingRole } = useServerAction(changeMemberRole);
  const { run: runRemove, pending: removing } = useServerAction(removeMember);
  const [error, setError] = useState<string | null>(null);
  const [removingMember, setRemovingMember] = useState<TeamMember | null>(null);
  const confirm = useDisclosure();

  const changeRole = useCallback(
    async (member: TeamMember, role: TeamRole) => {
      setError(null);
      const res = await runRole(member.userId, role);
      if (res.ok) router.refresh();
      else setError(res.error.message);
    },
    [runRole, router],
  );

  const askToRemove = useCallback(
    (member: TeamMember) => {
      setError(null);
      setRemovingMember(member);
      confirm.show();
    },
    [confirm],
  );

  const remove = useCallback(async () => {
    if (!removingMember) return;
    const res = await runRemove(removingMember.userId);
    confirm.hide();
    if (res.ok) router.refresh();
    else setError(res.error.message);
  }, [removingMember, runRemove, confirm, router]);

  return {
    invite,
    changeRole,
    changingRole,
    error,
    removingMember,
    confirmOpen: confirm.open,
    askToRemove,
    cancelRemove: confirm.hide,
    remove,
    removing,
  };
}
