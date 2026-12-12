"use server";

import { universalApi } from "@/actions/universal-api";
import { checked } from "@/lib/api/contract";
import { isApiConfigured } from "@/lib/api/config";
import { clearWalletToken, saveWalletToken } from "@/lib/api/cookies";
import { errors, invalid } from "@/lib/api/errors";
import { autoSendResult, awaitingSignature, signPlan, treasuryWallet, walletUnlockGrant } from "@/lib/api/schemas/wallet";
import { apiWrite, noContent, reasonError } from "@/lib/api/write";
import { codeError } from "@/lib/auth/messages";
import { isAddressOn, isTxHashOn, newWalletErrors } from "@/lib/wallet/form";
import { isAuthCode, isToken } from "@/lib/utils/validation";
import type { ActionResult } from "@/types/shared";
import type { AutoSendResult, AwaitingSignature, ChainNetwork, NewWalletValues, SignPlan, TreasuryWallet, WalletUnlock } from "@/types/wallet";

/**
 * The Wallet page (`/admin/treasury-wallets`). Addresses only: no field here
 * ever takes a private key. Every call carries the 10-minute unlock token;
 * adding or turning off an address also takes a fresh 2-step code.
 */

const BASE = "/admin/treasury-wallets";
const badId = (): ActionResult<never> => ({ ok: false, error: { code: "not_found", message: "This no longer exists. Refresh the page.", status: 404 } });

/** The authenticator code that opens the page for 10 minutes. The token stays in an HttpOnly cookie. */
export async function unlockWallet(code: string): Promise<ActionResult<WalletUnlock>> {
  if (!isAuthCode(code)) return { ok: false, error: invalid({ code: "Enter the 6-digit code from your authenticator app." }) };
  if (!isApiConfigured()) return { ok: false, error: errors.notConfigured() };
  const res = checked(await universalApi({ endpoint: `${BASE}/unlock`, method: "POST", data: { code } }), walletUnlockGrant, `POST ${BASE}/unlock`);
  if (!res.ok) return { ok: false, error: codeError(res.error) };
  await saveWalletToken(res.data.walletToken, res.data.expiresAt);
  return { ok: true, data: { expiresAt: res.data.expiresAt } };
}

/** Locks the page again now, without waiting for the 10 minutes. */
export async function lockWallet(): Promise<ActionResult<null>> {
  await clearWalletToken();
  return { ok: true, data: null };
}

/** A new hot or cold address. It turns on after 24 hours; every admin gets an email. */
export async function addWallet(values: NewWalletValues): Promise<ActionResult<TreasuryWallet>> {
  const fields = newWalletErrors(values);
  const why = reasonError(values?.reason);
  if (why) fields.reason = why;
  if (Object.keys(fields).length) return { ok: false, error: invalid(fields) };
  return apiWrite(
    `${BASE}/wallets`,
    "POST",
    { label: values.label.trim(), network: values.network, address: values.address.trim(), kind: values.kind, reason: values.reason.trim() },
    treasuryWallet,
    { stepUp: true, wallet: true },
  );
}

/** Turns an address off for good (it is never deleted: old transfers still point to it). */
export async function disableWallet(id: string, reason: string): Promise<ActionResult<TreasuryWallet>> {
  if (!isToken(id)) return badId();
  const why = reasonError(reason);
  if (why) return { ok: false, error: invalid({ reason: why }) };
  return apiWrite(`${BASE}/wallets/${encodeURIComponent(id)}/disable`, "POST", { reason: reason.trim() }, treasuryWallet, { stepUp: true, wallet: true });
}

/** Stops or starts showing a hot wallet to investors who deposit. */
export async function setWalletDeposits(id: string, on: boolean): Promise<ActionResult<TreasuryWallet>> {
  if (!isToken(id)) return badId();
  return apiWrite(`${BASE}/wallets/${encodeURIComponent(id)}/deposits`, "POST", { on: on === true }, treasuryWallet, { wallet: true });
}

/** Holds a withdrawal for this admin for 10 minutes and says exactly what to send. */
export async function startSigning(id: string): Promise<ActionResult<SignPlan>> {
  if (!isToken(id)) return badId();
  return apiWrite(`${BASE}/withdrawals/${encodeURIComponent(id)}/sign-start`, "POST", {}, signPlan, { wallet: true });
}

/** Lets someone else send it (the admin closed TronLink without sending). */
export async function cancelSigning(id: string): Promise<ActionResult<null>> {
  if (!isToken(id)) return badId();
  return apiWrite(`${BASE}/withdrawals/${encodeURIComponent(id)}/sign-cancel`, "POST", {}, noContent, { wallet: true });
}

/**
 * The transaction ID of a withdrawal sent by hand (TronLink, or any of our
 * hot wallets). The API marks it sent; the chain check completes it.
 */
export async function recordBroadcast(id: string, txHash: string, fromAddress: string, network: ChainNetwork = "TRC20"): Promise<ActionResult<AwaitingSignature>> {
  if (!isToken(id)) return badId();
  const name = network === "BEP20" ? "BEP-20" : "Tron";
  const fields: Record<string, string> = {};
  if (!isTxHashOn(network, txHash)) fields.txHash = `That isn't a ${name} transaction ID.`;
  if (!isAddressOn(network, fromAddress)) fields.fromAddress = `That isn't a ${name} address.`;
  if (Object.keys(fields).length) return { ok: false, error: invalid(fields) };
  return apiWrite(`${BASE}/withdrawals/${encodeURIComponent(id)}/broadcast`, "POST", { txHash: txHash.trim(), fromAddress: fromAddress.trim() }, awaitingSignature, { wallet: true });
}

/**
 * "Send again": the server sends an approved withdrawal with its payout key
 * (approving tried once; it stops on the limits, a missing key or low gas).
 * Sends money, so it takes a fresh 2-step code.
 */
export async function autoSendWithdrawal(id: string): Promise<ActionResult<AutoSendResult>> {
  if (!isToken(id)) return badId();
  return apiWrite(`${BASE}/withdrawals/${encodeURIComponent(id)}/auto-send`, "POST", {}, autoSendResult, { stepUp: true, wallet: true });
}
