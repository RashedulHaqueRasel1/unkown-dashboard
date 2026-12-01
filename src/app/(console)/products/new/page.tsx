import type { Metadata } from "next";
import { NewProductForm } from "@/components/products/NewProductForm";
import { ConsolePage } from "@/components/shell/ConsoleShell";
import { PageHeader } from "@/components/shell/PageHeader";
import { SignedIn } from "@/components/shell/SignedIn";
import { Notice } from "@/components/ui";

export const metadata: Metadata = { title: "New product" };

/** A35: a new product starts as a draft with its name (flow F5). */
export default function NewProductPage() {
  return (
    <SignedIn area="company" permission="product.create">
      {({ user }) => (
        <ConsolePage>
          <PageHeader title="New product" back={{ href: "/products", label: "Products" }} meta="Start with the name. You fill in the rest on the product's page, then send it for review." />
          <div className="mt-6">
            {user.company?.status === "suspended" ? <Notice tone="caution">Your company is suspended, so it can&apos;t add products now.</Notice> : <NewProductForm />}
          </div>
        </ConsolePage>
      )}
    </SignedIn>
  );
}
