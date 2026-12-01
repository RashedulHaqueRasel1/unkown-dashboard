import { universalApi, type ApiResult } from "@/actions/universal-api";
import type { ApiError } from "@/types/shared";

/**
 * Harness for the server-action layer. Every action funnels through
 * universalApi, so mocking that one module covers the whole layer.
 *
 *   jest.mock("@/actions/universal-api");
 *
 *   it("approves the withdrawal", async () => {
 *     apiMock.succeedsWith(makeWithdrawal({ status: "approved" }));
 *     await expect(approveWithdrawal(input)).resolves.toMatchObject({ ok: true });
 *     expect(apiMock.lastCall()).toMatchObject({ endpoint: "/admin/withdrawals/wd_9/approve", stepUpToken: "stp_1" });
 *   });
 */

const mocked = universalApi as jest.MockedFunction<typeof universalApi>;

export interface ApiCall {
  endpoint: string;
  method?: string;
  data?: unknown;
  [key: string]: unknown;
}

const ok = (data: unknown, status = 200): ApiResult => ({ ok: true, status, data, durationMs: 1 });

const fail = (error: Partial<ApiError> & { code: string }, status = error.status ?? 400): ApiResult => ({
  ok: false,
  status,
  error: { message: "Something went wrong.", status, ...error },
  ...(status === 401 ? { unauthorized: true } : {}),
  durationMs: 1,
});

export const apiMock = {
  /** The underlying mock, for assertions this helper doesn't cover. */
  raw: mocked,

  succeedsWith(data: unknown, status = 200) {
    mocked.mockResolvedValue(ok(data, status));
    return apiMock;
  },

  failsWith(error: Partial<ApiError> & { code: string }, status?: number) {
    mocked.mockResolvedValue(fail(error, status));
    return apiMock;
  },

  /** Queue distinct responses for code that makes several calls. */
  respondsInSequence(...responses: Array<{ data: unknown } | { error: Partial<ApiError> & { code: string } }>) {
    for (const r of responses) mocked.mockResolvedValueOnce("data" in r ? ok(r.data) : fail(r.error));
    return apiMock;
  },

  /** Arguments of the most recent call. */
  lastCall(): ApiCall {
    const calls = mocked.mock.calls;
    if (calls.length === 0) throw new Error("apiMock.lastCall(): universalApi was never called");
    return calls[calls.length - 1][0] as ApiCall;
  },

  callCount: () => mocked.mock.calls.length,
};

/** Resets the mock between tests. Call once inside each describe block. */
export function useApiMock() {
  beforeEach(() => mocked.mockReset());
}
