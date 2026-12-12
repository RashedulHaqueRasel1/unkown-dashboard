import { KYC_LATE_HOURS } from "@/lib/investors/labels";
import type { KycQueueItem, KycReview } from "@/types/investors";

/**
 * What the identity-check screens work out from the API's data: the checks a
 * reviewer gets for free, the ones they still do by eye, and the queue's
 * numbers. Pure, so the screens stay thin and this is tested on its own.
 */

export type CheckState = "pass" | "fail" | "unknown";
export type AutoCheck = { key: string; label: string; detail: string; state: CheckState };

/** Two letters for an avatar: "Amina Rahman" → "AR", "Cher" → "CH". */
export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

/** Every photo the document type needs: a passport has no back. */
export function missingPhotos(r: Pick<KycReview, "document" | "images">): string[] {
  const missing: string[] = [];
  if (!r.images.documentFront) missing.push("ID front");
  if (r.document?.type !== "passport" && !r.images.documentBack) missing.push("ID back");
  if (!r.images.selfie) missing.push("selfie");
  return missing;
}

/** The checks the data answers on its own. The reviewer still looks at the photos. */
export function autoChecks(r: KycReview): AutoCheck[] {
  const age: AutoCheck =
    r.ageYears === null
      ? { key: "age", label: "18 or older", detail: "No date of birth given.", state: "unknown" }
      : r.ageYears >= 18
        ? { key: "age", label: "18 or older", detail: `${r.ageYears} years old.`, state: "pass" }
        : { key: "age", label: "18 or older", detail: `${r.ageYears} years old: too young to invest.`, state: "fail" };

  const missing = missingPhotos(r);
  const photos: AutoCheck = missing.length
    ? { key: "photos", label: "All photos sent", detail: `Missing: ${missing.join(", ")}.`, state: "fail" }
    : { key: "photos", label: "All photos sent", detail: r.document?.type === "passport" ? "Passport page and selfie." : "ID front, back and selfie.", state: "pass" };

  const a = r.address;
  const gaps = a ? [!a.line1 && "street", !a.city && "city", !a.postcode && "postcode", !a.country && "country"].filter((g): g is string => !!g) : [];
  const address: AutoCheck = !a
    ? { key: "address", label: "Full address", detail: "No address given.", state: "fail" }
    : gaps.length
      ? { key: "address", label: "Full address", detail: `Missing the ${gaps.join(", ")}.`, state: "fail" }
      : { key: "address", label: "Full address", detail: "Street, city, postcode and country.", state: "pass" };

  const details: AutoCheck = r.personal
    ? { key: "details", label: "Personal details", detail: "Name, date of birth and nationality.", state: "pass" }
    : { key: "details", label: "Personal details", detail: "Not filled in.", state: "fail" };

  return [details, age, address, photos];
}

/** What only a person can check, comparing the photos with what was typed. */
export function eyeChecks(r: Pick<KycReview, "personal">): { key: string; label: string }[] {
  const name = r.personal?.fullName;
  return [
    { key: "name", label: name ? `The name on the ID reads “${name}”` : "The name on the ID matches what they typed" },
    { key: "dob", label: "The date of birth on the ID matches" },
    { key: "clear", label: "The ID is sharp, whole and not expired" },
    { key: "face", label: "The selfie is the same person as the ID photo" },
  ];
}

/** Where this check sits in the waiting queue: "2 of 7", the one before and after. */
export function queuePosition(ids: string[], current: string): { index: number; count: number; previous: string | null; next: string | null } | null {
  const index = ids.indexOf(current);
  if (index < 0) return null;
  return { index: index + 1, count: ids.length, previous: ids[index - 1] ?? null, next: ids[index + 1] ?? null };
}

/** The numbers above the waiting queue, from the page of checks in hand. */
export function queueStats(rows: Pick<KycQueueItem, "waitingHours">[]): { late: number; oldestHours: number | null } {
  let late = 0;
  let oldest: number | null = null;
  for (const r of rows) {
    if (r.waitingHours > KYC_LATE_HOURS) late++;
    if (oldest === null || r.waitingHours > oldest) oldest = r.waitingHours;
  }
  return { late, oldestHours: oldest };
}
