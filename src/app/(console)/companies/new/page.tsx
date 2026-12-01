import type { Metadata } from "next";
import { NewCompanyForm } from "@/components/companies/NewCompanyForm";
import { ConsolePage } from "@/components/shell/ConsoleShell";
import { PageHeader } from "@/components/shell/PageHeader";
import { SignedIn } from "@/components/shell/SignedIn";

export const metadata: Metadata = { title: "Add a company" };

/** A company without an application (flow F3, A23). */
export default function NewCompanyPage() {
  return (
    <SignedIn area="admin" permission="company.manage">
      {() => (
        <ConsolePage>
          <PageHeader title="Add a company" back={{ href: "/companies", label: "Companies" }} meta="For a company that didn't apply on the public site." />
          <div className="mt-6 max-w-4xl">
            <NewCompanyForm />
          </div>
        </ConsolePage>
      )}
    </SignedIn>
  );
}
