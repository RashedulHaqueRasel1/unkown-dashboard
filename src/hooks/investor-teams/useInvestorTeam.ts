"use client";

import { useCallback, useState } from "react";
import { answerTeamJoin, changeTeamMember, closeTeam, editTeam, inviteToTeam, removeTeamLogo } from "@/actions/investor-teams/investor-teams";
import { useDialogForm } from "@/hooks/shared/useForm";
import { useStepUpForm } from "@/hooks/shared/useStepUpForm";
import { teamEditInput, toTeamChanges, type TeamEditInput } from "@/lib/investor-teams/form";
import { handle } from "@/lib/investor-teams/labels";
import type { JoinAnswer, MemberChange, TeamAdmin, TeamJoin, TeamMemberAdmin } from "@/types/investor-teams";

type Reason = { reason: string };

/** The buttons on a team's page: edit, invite, take off the logo, close. One message shows at a time, the latest. */
export function useTeamActions(team: TeamAdmin) {
  const { id } = team;
  const [notice, say] = useState<string | null>(null);

  const edit = useDialogForm(
    useCallback((v: TeamEditInput) => editTeam(id, toTeamChanges(v, team), v.reason), [id, team]),
    teamEditInput(team),
    { onSuccess: useCallback(() => say("Saved. The team sees it now."), []) },
  );
  const invite = useDialogForm(
    useCallback((v: Reason & { username: string }) => inviteToTeam(id, v.username, v.reason), [id]),
    { username: "", reason: "" },
    { onSuccess: useCallback(() => say("Invited. They have 24 hours to accept."), []) },
  );
  const logo = useDialogForm(
    useCallback((v: Reason) => removeTeamLogo(id, v.reason), [id]),
    { reason: "" },
    { onSuccess: useCallback(() => say("Logo removed. The team shows its first letter instead."), []) },
  );
  const close = useStepUpForm(
    useCallback((v: Reason) => closeTeam(id, v.reason), [id]),
    { reason: "" },
    { onSuccess: useCallback(() => say("Team closed. Every member was told."), []) },
  );

  const fresh = <F extends { open: () => void }>(form: F): F => ({
    ...form,
    open: () => {
      say(null);
      form.open();
    },
  });
  return { notice, edit: fresh(edit), invite: fresh(invite), logo: fresh(logo), close: fresh(close) };
}

/** Changing one member: a role, the leader, or taking them out. */
export function useTeamMembers(teamId: string) {
  const [notice, say] = useState<string | null>(null);
  const [member, setMember] = useState<TeamMemberAdmin | null>(null);
  const form = useDialogForm(
    useCallback((v: Reason & { change: MemberChange | "" }) => changeTeamMember(teamId, member?.id ?? "", v.change, v.reason), [teamId, member]),
    { change: "", reason: "" } as Reason & { change: MemberChange | "" },
    { onSuccess: useCallback(() => say(member ? `Done. ${handle(member)} was told.` : null), [member]) },
  );
  const { open } = form;
  return {
    ...form,
    notice,
    member,
    manage: useCallback(
      (m: TeamMemberAdmin) => {
        say(null);
        setMember(m);
        open();
      },
      [open],
    ),
  };
}

const ANSWERED: Record<JoinAnswer, (who: string) => string> = {
  approve: (who) => `${who} is in the team now.`,
  reject: (who) => `${who}'s request was declined.`,
  cancel: (who) => `${who}'s invite was taken back.`,
};

/** Answering a join request for the team, or taking back its invite. */
export function useTeamJoins(teamId: string) {
  const [notice, say] = useState<string | null>(null);
  const [asked, setAsked] = useState<{ join: TeamJoin; answer: JoinAnswer } | null>(null);
  const form = useDialogForm(
    useCallback((v: Reason) => answerTeamJoin(teamId, asked?.join.id ?? "", asked?.answer ?? "approve", v.reason), [teamId, asked]),
    { reason: "" },
    { onSuccess: useCallback(() => say(asked ? ANSWERED[asked.answer](handle(asked.join.investor)) : null), [asked]) },
  );
  const { open } = form;
  return {
    form,
    notice,
    asked,
    ask: useCallback(
      (join: TeamJoin, answer: JoinAnswer) => {
        say(null);
        setAsked({ join, answer });
        open();
      },
      [open],
    ),
  };
}
