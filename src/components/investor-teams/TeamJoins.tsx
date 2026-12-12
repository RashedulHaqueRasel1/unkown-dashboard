"use client";

import Link from "next/link";
import { ReasonDialog } from "@/components/investors/ReasonDialog";
import { Button, LocalTime, Notice, StatusBadge } from "@/components/ui";
import { useTeamJoins } from "@/hooks/investor-teams/useInvestorTeam";
import { handle } from "@/lib/investor-teams/labels";
import type { JoinAnswer, TeamJoin } from "@/types/investor-teams";

const WORDS: Record<JoinAnswer, { title: (who: string) => string; confirm: string; busy: string; tone: "primary" | "danger"; effect: string }> = {
  approve: { title: (who) => `Let ${who} join?`, confirm: "Approve", busy: "Approving…", tone: "primary", effect: "They join the team now and are told." },
  reject: { title: (who) => `Decline ${who}?`, confirm: "Decline", busy: "Declining…", tone: "danger", effect: "They are told, and can ask again." },
  cancel: { title: (who) => `Take back ${who}'s invite?`, confirm: "Take back invite", busy: "Saving…", tone: "danger", effect: "They can't accept it any more." },
};

/** Who asked to join and who was invited. Each ends by itself 24 hours after it was sent. */
export function TeamJoins({ teamId, joins, canEdit }: { teamId: string; joins: TeamJoin[]; canEdit: boolean }) {
  const { form, notice, asked, ask } = useTeamJoins(teamId);
  const words = WORDS[asked?.answer ?? "approve"];
  return (
    <div className="flex flex-col gap-3">
      {notice && <Notice tone="success">{notice}</Notice>}
      {joins.length === 0 && <p className="text-sm text-ink-500">Nobody is waiting.</p>}
      <ul className="divide-y divide-mist-200">
        {joins.map((j) => (
          <li key={j.id} className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
            <div className="min-w-0 text-sm">
              <p className="flex flex-wrap items-center gap-2">
                <Link href={`/investors/${encodeURIComponent(j.investor.id)}`} className="font-semibold text-ink-900 hover:text-green-700">
                  {handle(j.investor)}
                </Link>
                <StatusBadge tone={j.kind === "request" ? "caution" : "neutral"}>{j.kind === "request" ? "Wants to join" : "Invited"}</StatusBadge>
              </p>
              <p className="mt-1 text-[13px] text-ink-500">
                Ends <LocalTime iso={j.expiresAt} />
              </p>
            </div>
            {canEdit && (
              <div className="flex flex-wrap gap-2">
                {j.kind === "request" ? (
                  <>
                    <Button tone="primary" className="min-h-9 px-3" onClick={() => ask(j, "approve")}>
                      Approve
                    </Button>
                    <Button className="min-h-9 px-3" onClick={() => ask(j, "reject")}>
                      Decline
                    </Button>
                  </>
                ) : (
                  <Button className="min-h-9 px-3" onClick={() => ask(j, "cancel")}>
                    Take back
                  </Button>
                )}
              </div>
            )}
          </li>
        ))}
      </ul>
      <ReasonDialog id="team-join" form={form} title={words.title(asked ? handle(asked.join.investor) : "them")} confirm={words.confirm} busyLabel={words.busy} tone={words.tone}>
        <p className="text-sm">{words.effect}</p>
      </ReasonDialog>
    </div>
  );
}
