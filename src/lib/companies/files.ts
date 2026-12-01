import { formatBytes } from "@/lib/utils/format";
import type { FilePurpose } from "@/types/companies";

/** What each kind of upload accepts (A29). Checked in the browser first, then again on the server. */
export const FILE_RULES: Record<FilePurpose, { types: string[]; maxBytes: number; label: string }> = {
  logo: { types: ["image/png", "image/webp", "image/svg+xml"], maxBytes: 1024 * 1024, label: "PNG, WebP or SVG" },
  product_image: { types: ["image/jpeg", "image/png", "image/webp"], maxBytes: 5 * 1024 * 1024, label: "JPEG, PNG or WebP" },
  document: { types: ["application/pdf"], maxBytes: 10 * 1024 * 1024, label: "PDF" },
};

/** "PNG, WebP or SVG, up to 1.0 MB". */
export const fileHint = (purpose: FilePurpose) => `${FILE_RULES[purpose].label}, up to ${formatBytes(FILE_RULES[purpose].maxBytes)}.`;

/** Why this file can't be used for `purpose`, or null when it can. */
export function fileError(purpose: FilePurpose, file: { type: string; size: number }): string | null {
  const rule = FILE_RULES[purpose];
  if (!rule.types.includes(file.type)) return `This file type can't be used. Choose a ${rule.label} file.`;
  if (file.size === 0) return "This file is empty.";
  if (file.size > rule.maxBytes) return `This file is too big. Choose one up to ${formatBytes(rule.maxBytes)}.`;
  return null;
}
