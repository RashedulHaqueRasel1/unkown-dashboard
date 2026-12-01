"use client";

import { useCallback, useState } from "react";
import { useRouter } from "next/navigation";
import { createCompany, setCompanyOwner, setCompanySuspended, startActingAs, updateCompanyAdmin, type CreateCompanyInput } from "@/actions/companies/manage";
import { useForm, useDialogForm } from "@/hooks/shared/useForm";
import { useServerAction } from "@/hooks/shared/useServerAction";
import { emptyProfileInput, type ProfileInput } from "@/lib/companies/profile";
import { CONSOLE_HOME } from "@/lib/navigation/console";
import type { CompanyAdmin } from "@/types/companies";

/** The admin's actions on one company's page (flows F3, F10). */
export function useCompanyAdmin(company: Pick<CompanyAdmin, "id" | "status" | "verified" | "slug" | "registrationNumber">) {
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
      (v: { verified: boolean; slug: string; registrationNumber: string; reason: string }) => {
        // Only what changed is sent, so an untouched address name never risks breaking links.
        const changes: Parameters<typeof updateCompanyAdmin>[1] = { reason: v.reason };
        if (v.verified !== company.verified) changes.verified = v.verified;
        if (v.slug !== company.slug) changes.slug = v.slug;
        if (v.registrationNumber !== (company.registrationNumber ?? "")) changes.registrationNumber = v.registrationNumber;
        return updateCompanyAdmin(id, changes);
      },
      [id, company.verified, company.slug, company.registrationNumber],
    ),
    { verified: company.verified, slug: company.slug, registrationNumber: company.registrationNumber ?? "", reason: "" },
  );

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

  return { suspend, owner, details, actAs, startingActAs, actAsError };
}

/** A new company without an application (A23): its details, the owner to invite, and why. */
export function useCreateCompany() {
  const router = useRouter();
  const onSuccess = useCallback((data: { company: CompanyAdmin }) => router.push(`/companies/${encodeURIComponent(data.company.id)}`), [router]);
  const form = useForm(
    createCompany,
    { ...emptyProfileInput(), registrationNumber: "", ownerEmail: "", ownerName: "", reason: "" } satisfies CreateCompanyInput,
    { onSuccess, refresh: false },
  );
  const { setValue, values } = form;
  return {
    ...form,
    set:
      <K extends keyof CreateCompanyInput>(key: K) =>
      (value: CreateCompanyInput[K]) =>
        setValue(key, value),
    /** The same setter, typed for the shared company fields (ProfileFields). */
    setProfile:
      <K extends keyof ProfileInput>(key: K) =>
      (value: ProfileInput[K]) =>
        setValue(key, value as CreateCompanyInput[K]),
    toggleCountry: (code: string) =>
      setValue("countries", values.countries.includes(code) ? values.countries.filter((c) => c !== code) : [...values.countries, code]),
  };
}
