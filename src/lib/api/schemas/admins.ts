import { isoDateTime, object, string, type Decoder } from "@/lib/api/decode";
import type { AdminInvite } from "@/types/admins";

/** Decoders for A10 to A13 (docs/admin/backend-docs/01-auth-roles-audit.md). A10's rows use `staffUser`. */

export const adminInvite: Decoder<AdminInvite> = object({ email: string, name: string, expiresAt: isoDateTime });
