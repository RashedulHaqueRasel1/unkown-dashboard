import type { ApiError } from "@/types/shared";

/**
 * Builders for test data: each gives a valid default that a test overrides
 * with only the fields it cares about. Add one per shape as features land
 * (makeStaffUser, makeAuditEntry…), matching docs/admin/backend-docs.
 */

export function makeApiError(overrides: Partial<ApiError> = {}): ApiError {
  return { code: "server_error", message: "Something went wrong on our side. Please try again in a moment.", status: 500, ...overrides };
}
