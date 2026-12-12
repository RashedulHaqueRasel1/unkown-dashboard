import { isApiConfigured } from "@/lib/api/config";
import { readWalletToken } from "@/lib/api/cookies";
import { awaitingSignature, signPlan, treasuryWallet, walletOverview, walletUnlockGrant } from "@/lib/api/schemas/wallet";
import { getWalletOverview } from "@/lib/api/wallet-data";
import { apiMock, useApiMock } from "@/test/api-mock";
import { makeAwaiting, makeSignPlan, makeTreasuryWallet, makeWalletOverview } from "@/test/wallet-factories";

jest.mock("@/actions/universal-api");
jest.mock("@/lib/api/config", () => ({ isApiConfigured: jest.fn(() => true) }));
jest.mock("@/lib/api/cookies", () => ({ readWalletToken: jest.fn(async () => "wlt_1"), readStepUpToken: jest.fn() }));
jest.mock("react", () => ({ ...jest.requireActual("react"), cache: (fn: unknown) => fn }));

beforeEach(() => {
  jest.mocked(isApiConfigured).mockReturnValue(true);
  jest.mocked(readWalletToken).mockResolvedValue("wlt_1");
});

describe("wallet decoders", () => {
  it("reads the page, a wallet, a withdrawal to send and a plan", () => {
    expect(walletOverview(makeWalletOverview())).toMatchObject({ ok: true });
    expect(treasuryWallet({ ...makeTreasuryWallet(), usdtCents: undefined, trx: undefined, lowTrx: undefined, openRequests: undefined })).toMatchObject({ ok: true, value: { usdtCents: null, trx: null, lowTrx: false, openRequests: 0 } });
    expect(awaitingSignature(makeAwaiting({ state: "sent", txHash: "a".repeat(64) }))).toMatchObject({ ok: true });
    expect(signPlan(makeSignPlan())).toMatchObject({ ok: true });
    expect(walletUnlockGrant({ walletToken: "wlt_1", expiresAt: "2026-12-10T10:10:00Z" })).toMatchObject({ ok: true });
  });

  it("never guesses a missing total", () => {
    const { totals, ...rest } = makeWalletOverview();
    expect(walletOverview(rest)).toMatchObject({ ok: false });
    expect(walletOverview({ ...makeWalletOverview(), totals: { ...totals, hotCents: "5" } })).toMatchObject({ ok: false, path: "$.totals.hotCents" });
  });
});

describe("getWalletOverview", () => {
  useApiMock();

  it("reads with the unlock token", async () => {
    apiMock.succeedsWith(makeWalletOverview());
    await expect(getWalletOverview()).resolves.toMatchObject({ ok: true, data: { network: "nile" } });
    expect(apiMock.lastCall()).toEqual({ endpoint: "/admin/treasury-wallets", walletToken: "wlt_1" });
  });

  it("answers locked without a token or when the API says so", async () => {
    jest.mocked(readWalletToken).mockResolvedValue(undefined);
    const calls = apiMock.callCount();
    await expect(getWalletOverview()).resolves.toMatchObject({ ok: false, status: 403, error: { code: "wallet_locked", message: expect.stringMatching(/10 minutes/) } });
    expect(apiMock.callCount()).toBe(calls);

    jest.mocked(readWalletToken).mockResolvedValue("wlt_old");
    apiMock.failsWith({ code: "wallet_locked" }, 403);
    await expect(getWalletOverview()).resolves.toMatchObject({ ok: false, error: { code: "wallet_locked", message: expect.stringMatching(/authenticator/) } });
  });

  it("answers not connected without an API", async () => {
    jest.mocked(isApiConfigured).mockReturnValue(false);
    await expect(getWalletOverview()).resolves.toMatchObject({ ok: false, error: { code: "api_not_configured" } });
  });
});
