"use server";

import { invalid } from "@/lib/api/errors";
import { companyProfile, storedFile } from "@/lib/api/schemas/companies";
import { apiWrite } from "@/lib/api/write";
import { profileErrors, type ProfileInput, toProfileChanges } from "@/lib/companies/profile";
import { FILE_RULES, fileError } from "@/lib/companies/files";
import type { CompanyProfile, FilePurpose, StoredFile } from "@/types/companies";
import type { ActionResult } from "@/types/shared";

/**
 * The company's own profile (A28) and files (A29). An admin acting as the
 * company uses the same actions: universalApi sends Act-As-Company.
 * Changes show in the investor app at once; there is no review.
 */

export async function updateProfile(input: ProfileInput): Promise<ActionResult<CompanyProfile>> {
  const fields = profileErrors(input);
  if (Object.keys(fields).length) return { ok: false, error: invalid(fields) };
  return apiWrite("/company/profile", "PATCH", toProfileChanges(input), companyProfile);
}

/** A29. Uploads a logo or a document; it is only used once saved into the profile. */
export async function uploadFile(form: FormData): Promise<ActionResult<StoredFile>> {
  const purpose = form.get("purpose");
  const file = form.get("file");
  if (typeof purpose !== "string" || !(purpose in FILE_RULES)) return { ok: false, error: invalid({ file: "Choose what this file is for." }) };
  if (!(file instanceof File)) return { ok: false, error: invalid({ file: "Choose a file." }) };
  const error = fileError(purpose as FilePurpose, { type: file.type, size: file.size });
  if (error) return { ok: false, error: invalid({ file: error }) };

  const body = new FormData();
  body.set("purpose", purpose);
  body.set("file", file, file.name);
  return apiWrite("/company/files", "POST", body, storedFile);
}
