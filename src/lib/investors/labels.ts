import type { BadgeTone } from "@/components/ui";
import type { DocumentType, InvestorStatus, KycStatus, RedoStep } from "@/types/investors";

/** Words and badge colours for investors and identity checks. The words carry the meaning (plan, section 8). */

export const INVESTOR_STATUSES: { value: InvestorStatus; label: string; tone: BadgeTone }[] = [
  { value: "active", label: "Active", tone: "live" },
  { value: "frozen", label: "On hold", tone: "danger" },
  { value: "closed", label: "Closed", tone: "neutral" },
];

export const investorStatus = (status: InvestorStatus) => INVESTOR_STATUSES.find((s) => s.value === status) ?? INVESTOR_STATUSES[0];

export const INVESTOR_SORTS = [
  { value: "-joinedAt", label: "Newest first" },
  { value: "joinedAt", label: "Oldest first" },
  { value: "name", label: "Name A to Z" },
  { value: "-totalCents", label: "Largest balance" },
];

export const KYC_STATUSES: { value: KycStatus; label: string; tone: BadgeTone }[] = [
  { value: "not_started", label: "Not started", tone: "neutral" },
  { value: "pending", label: "Waiting", tone: "caution" },
  { value: "approved", label: "Approved", tone: "success" },
  { value: "rejected", label: "Rejected", tone: "danger" },
];

export const kycStatus = (status: KycStatus) => KYC_STATUSES.find((s) => s.value === status) ?? KYC_STATUSES[0];

/** The queue's tabs (A75): waiting is the default. */
export const KYC_QUEUE_STATUSES = KYC_STATUSES.filter((s) => s.value !== "not_started");

export const DOCUMENT_TYPES: Record<DocumentType, string> = {
  passport: "Passport",
  national_id: "National ID",
  driving_licence: "Driving licence",
};

export const REDO_STEPS: { value: RedoStep; label: string }[] = [
  { value: "personal", label: "Personal details" },
  { value: "address", label: "Address" },
  { value: "document", label: "ID document" },
  { value: "selfie", label: "Selfie" },
];

export const redoStepLabel = (step: RedoStep) => REDO_STEPS.find((s) => s.value === step)?.label ?? "ID document";

/** The investor app says "Taking longer than usual" at 24 hours, so the queue warns at 20. */
export const KYC_LATE_HOURS = 20;

/** Red past the late mark, amber from 12 hours, plain before that. */
export function kycWaitTone(hours: number): BadgeTone {
  if (hours > KYC_LATE_HOURS) return "danger";
  if (hours >= 12) return "caution";
  return "neutral";
}

/** "5h", "1 day 2h": how long a check has waited, from the API's whole hours. */
export function waitingHoursText(hours: number): string {
  if (hours < 24) return `${hours}h`;
  const days = Math.floor(hours / 24);
  const rest = hours % 24;
  return `${days} ${days === 1 ? "day" : "days"}${rest ? ` ${rest}h` : ""}`;
}
