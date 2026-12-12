"use client";

import { useCallback, useState } from "react";
import { useRouter } from "next/navigation";
import { createCompany, setCompanyOwner, setCompanySuspended, startActingAs, updateCompanyAdmin, type CreateCompanyInput } from "@/actions/companies/manage";
import { useForm, useDialogForm } from "@/hooks/shared/useForm";
import { useServerAction } from "@/hooks/shared/useServerAction";
import { emptyProfileInput, profileEditors, profileStrength, type ProfileInput } from "@/lib/companies/profile";
import { CONSOLE_HOME } from "@/lib/navigation/console";
import type { CompanyAdmin, TrustCheck } from "@/types/companies";

const sameChecks = (a: TrustCheck[], b: TrustCheck[]) => a.length === b.length && a.every((c) => b.includes(c));

/** The admin's actions on one company's page (flows F3, F10). */
export function useCompanyAdmin(company: Pick<CompanyAdmin, "id" | "status" | "verified" | "slug" | "registrationNumber" | "trustChecks">) {
  const router = useRouter();
  const { id } = company;

  const suspend = useDialogForm(
    useCallback((v: { reason: string }) => setCompanySuspended(id, company.status === "active", v.reason), [id, company.status]),
    { reason: "" },
  );
  const owner = useDialogForm(
    useCallback((v: { email: string; name: string; reason: string }) => setCompanyOwner(id, v), [id]),
    { email: "", name: "", reason: "" },
  );
  const details = useDialogForm(
    useCallback(
      (v: { verified: boolean; slug: string; registrationNumber: string; trustChecks: TrustCheck[]; reason: string }) => {
        // Only what changed is sent, so an untouched address name never risks breaking links.
        const changes: Parameters<typeof updateCompanyAdmin>[1] = { reason: v.reason };
        if (v.verified !== company.verified) changes.verified = v.verified;
        if (v.slug !== company.slug) changes.slug = v.slug;
        if (v.registrationNumber !== (company.registrationNumber ?? "")) changes.registrationNumber = v.registrationNumber;
        if (!sameChecks(v.trustChecks, company.trustChecks)) changes.trustChecks = v.trustChecks;
        return updateCompanyAdmin(id, changes);
      },
      [id, company.verified, company.slug, company.registrationNumber, company.trustChecks],
    ),
    { verified: company.verified, slug: company.slug, registrationNumber: company.registrationNumber ?? "", trustChecks: company.trustChecks, reason: "" },
  );
  const toggleCheck = (check: TrustCheck) =>
    details.setValue("trustChecks", details.values.trustChecks.includes(check) ? details.values.trustChecks.filter((c) => c !== check) : [...details.values.trustChecks, check]);

  const { run: runActAs, pending: startingActAs } = useServerAction(startActingAs);
  const [actAsError, setActAsError] = useState<string | null>(null);
  const actAs = useCallback(async () => {
    setActAsError(null);
    const res = await runActAs(id);
    if (res.ok) {
      router.push(CONSOLE_HOME);
      router.refresh();
    } else {
      setActAsError(res.error.message);
    }
    return res;
  }, [runActAs, id, router]);

  return { suspend, owner, details, toggleCheck, actAs, startingActAs, actAsError };
}

const emptyCreateInput = (): CreateCompanyInput => ({
  ...emptyProfileInput(),
  registrationNumber: "",
  verified: false,
  trustChecks: [],
  ownerEmail: "",
  ownerName: "",
  reason: "",
});

/**
 * A new company without an application (A23): its details and trust profile,
 * what the admin has already checked, the owner to invite, and why.
 */
export function useCreateCompany() {
  const router = useRouter();
  const onSuccess = useCallback((data: { company: CompanyAdmin }) => router.push(`/companies/${encodeURIComponent(data.company.id)}`), [router]);
  const [initial] = useState(emptyCreateInput);
  const form = useForm(createCompany, initial, { onSuccess, refresh: false });
  const { setValue, values } = form;
  /** The same setter, typed for the shared company fields (the profile sections). */
  const setProfile = useCallback(<K extends keyof ProfileInput>(key: K, value: ProfileInput[K]) => setValue(key, value as CreateCompanyInput[K]), [setValue]);

  return {
    ...form,
    set:
      <K extends keyof CreateCompanyInput>(key: K) =>
      (value: CreateCompanyInput[K]) =>
        setValue(key, value),
    setProfile:
      <K extends keyof ProfileInput>(key: K) =>
      (value: ProfileInput[K]) =>
        setProfile(key, value),
    editors: profileEditors(values, setProfile),
    toggleCheck: (check: TrustCheck) =>
      setValue("trustChecks", values.trustChecks.includes(check) ? values.trustChecks.filter((c) => c !== check) : [...values.trustChecks, check]),
    strength: profileStrength(values),
  };
}
