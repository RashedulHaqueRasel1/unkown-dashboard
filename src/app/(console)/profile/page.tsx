import type { Metadata } from "next";
import { ProfileForm } from "@/components/companies/ProfileForm";
import { ConsolePage } from "@/components/shell/ConsoleShell";
import { PageHeader } from "@/components/shell/PageHeader";
import { SignedIn } from "@/components/shell/SignedIn";
import { ErrorState } from "@/components/ui";
import { getCompanyProfile } from "@/lib/api/company-data";

export const metadata: Metadata = { title: "Company profile" };

/** The company's own profile (A28): owners, and admins acting as the company. */
export default function ProfilePage() {
  return (
    <SignedIn area="company" permission="company.profile.edit">
      {({ user }) => <Profile suspended={user.company?.status === "suspended"} />}
    </SignedIn>
  );
}

async function Profile({ suspended }: { suspended: boolean }) {
  const res = await getCompanyProfile();
  return (
    <ConsolePage>
      <PageHeader title="Company profile" meta="What investors see on your company's page. Changes show at once." />
      <div className="mt-6 max-w-4xl">
        {res.ok ? <ProfileForm profile={res.data} readOnly={suspended} /> : <ErrorState title="Your profile didn't load" message={res.error.message} />}
      </div>
    </ConsolePage>
  );
}
