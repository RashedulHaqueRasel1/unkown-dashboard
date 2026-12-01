"use client";

import { useCallback, useState } from "react";
import { updateProfile, uploadFile } from "@/actions/company/profile";
import { useForm } from "@/hooks/shared/useForm";
import { useServerAction } from "@/hooks/shared/useServerAction";
import { fileError } from "@/lib/companies/files";
import { profileToInput, type ProfileInput } from "@/lib/companies/profile";
import type { CompanyProfile, FilePurpose, StoredFile } from "@/types/companies";

/** Uploads one file (A29) after checking it here first. */
export function useFileUpload(purpose: FilePurpose) {
  const { run, pending } = useServerAction(uploadFile);
  const [error, setError] = useState<string | null>(null);

  const upload = useCallback(
    async (file: File | null | undefined): Promise<StoredFile | null> => {
      setError(null);
      if (!file) return null;
      const problem = fileError(purpose, file);
      if (problem) {
        setError(problem);
        return null;
      }
      const form = new FormData();
      form.set("purpose", purpose);
      form.set("file", file);
      const res = await run(form);
      if (!res.ok) {
        setError(res.error.fields?.file ?? res.error.message);
        return null;
      }
      return res.data;
    },
    [purpose, run],
  );

  return { upload, pending, error };
}

/**
 * The company profile (A28): every field investors see on the company page,
 * the logo and documents. Saving shows "Saved"; changes go live at once.
 */
export function useProfileForm(profile: CompanyProfile) {
  const form = useForm(updateProfile, profileToInput(profile));
  const logo = useFileUpload("logo");
  const document = useFileUpload("document");
  const [logoPreview, setLogoPreview] = useState<string | null>(profile.logoUrl);
  const [documentTitle, setDocumentTitle] = useState("");
  const { setValue, values } = form;

  const changeLogo = useCallback(
    async (file: File | null | undefined) => {
      const stored = await logo.upload(file);
      if (!stored) return;
      setValue("logoFileId", stored.id);
      setLogoPreview(stored.url);
    },
    [logo, setValue],
  );

  const removeLogo = useCallback(() => {
    setValue("logoFileId", null);
    setLogoPreview(null);
  }, [setValue]);

  const addDocument = useCallback(
    async (file: File | null | undefined) => {
      const stored = await document.upload(file);
      if (!stored) return;
      const title = documentTitle.trim() || stored.name.replace(/\.pdf$/i, "");
      setValue("documents", [...values.documents, { fileId: stored.id, title }]);
      setDocumentTitle("");
    },
    [document, documentTitle, setValue, values.documents],
  );

  const removeDocument = useCallback(
    (fileId: string) => setValue("documents", values.documents.filter((d) => d.fileId !== fileId)),
    [setValue, values.documents],
  );

  const toggleCountry = useCallback(
    (code: string) =>
      setValue("countries", values.countries.includes(code) ? values.countries.filter((c) => c !== code) : [...values.countries, code]),
    [setValue, values.countries],
  );

  return {
    ...form,
    set: <K extends keyof ProfileInput>(key: K) => (value: ProfileInput[K]) => setValue(key, value),
    logoPreview,
    changeLogo,
    removeLogo,
    logoUploading: logo.pending,
    logoError: logo.error,
    documentTitle,
    setDocumentTitle,
    addDocument,
    removeDocument,
    documentUploading: document.pending,
    documentError: document.error,
    toggleCountry,
  };
}
