import type { Metadata } from "next";
import { NotesSkeleton } from "@/components/investors/InvestorSkeletons";
import { NotesList } from "@/components/investors/NotesList";
import { SignedIn } from "@/components/shell/SignedIn";
import { ErrorState } from "@/components/ui";
import { getNotes } from "@/lib/api/investor-data";
import { can } from "@/lib/permissions";

export const metadata: Metadata = { title: "Investor · Notes" };

/** Notes between admins, newest first. */
export default function InvestorNotesPage({ params }: PageProps<"/investors/[id]/notes">) {
  return (
    <SignedIn area="admin" permission="investor.read" fallback={<NotesSkeleton />}>
      {({ user }) => <Notes params={params} canWrite={can(user, "investor.edit")} />}
    </SignedIn>
  );
}

async function Notes({ params, canWrite }: { params: PageProps<"/investors/[id]/notes">["params"]; canWrite: boolean }) {
  const { id } = await params;
  const notes = await getNotes(id);
  if (!notes.ok) return <ErrorState title="Notes didn't load" message={notes.error.message} />;
  return <NotesList investorId={id} notes={notes.data} canWrite={canWrite} />;
}
