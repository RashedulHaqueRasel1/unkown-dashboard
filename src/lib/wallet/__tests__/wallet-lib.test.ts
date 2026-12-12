import { emptyNewWallet, isAddressOn, isBscAddress, isTxHashOn, isTronAddress, isTxHash, newWalletErrors, shortAddress, unitsToUsdt } from "@/lib/wallet/form";
import { networkName, networkOf, transferMatches, tronLinkError } from "@/lib/wallet/tronlink";
import { HOT, TO, TXID, USDT, makeSignPlan } from "@/test/wallet-factories";

describe("wallet form", () => {
  it("checks the new address form", () => {
    expect(newWalletErrors({ ...emptyNewWallet(), label: "Hot 2", address: HOT })).toEqual({});
    expect(newWalletErrors({ label: "x".repeat(41), address: "T123", kind: "hot" })).toEqual({ label: expect.stringMatching(/40/), address: expect.any(String) });
    expect(Object.keys(newWalletErrors(undefined))).toEqual(["label", "address", "kind"]);
    const bsc = "0x" + "ab".repeat(20);
    expect(newWalletErrors({ ...emptyNewWallet("BEP20"), label: "Hot B", address: bsc })).toEqual({});
    expect(newWalletErrors({ ...emptyNewWallet("BEP20"), label: "Hot B", address: HOT })).toEqual({ address: expect.stringMatching(/BEP-20/) });
    expect(newWalletErrors({ ...emptyNewWallet(), network: "ERC20" as never, label: "Hot B", address: bsc })).toEqual({ network: expect.any(String) });
    expect(isAddressOn("BEP20", bsc)).toBe(true);
    expect(isBscAddress("0x12")).toBe(false);
    expect(isTxHashOn("BEP20", "0x" + TXID)).toBe(true);
    expect(isTxHashOn("BEP20", TXID)).toBe(true);
    expect(isTxHashOn("TRC20", "0x" + TXID)).toBe(false);
    expect(isTxHashOn("BEP20", 7)).toBe(false);
  });

  it("reads addresses, ids and amounts", () => {
    expect(isTronAddress(HOT)).toBe(true);
    expect(isTronAddress("0x0000000000000000000000000000000000000000")).toBe(false);
    expect(isTronAddress(5)).toBe(false);
    expect(isTxHash(TXID)).toBe(true);
    expect(isTxHash("zz")).toBe(false);
    expect(shortAddress(HOT)).toBe("TJRabP…RTv8");
    expect(shortAddress("T12")).toBe("T12");
    expect(unitsToUsdt("49000000")).toBe("49.000000");
    expect(unitsToUsdt("5")).toBe("0.000005");
    expect(unitsToUsdt("x")).toBe("0.000000");
  });
});

describe("TronLink checks", () => {
  // A fake toHex: the test only needs it to be consistent.
  const hexOf: Record<string, string> = { [TO]: `41${"1".repeat(40)}`, [USDT]: `41${"2".repeat(40)}`, [HOT]: `41${"3".repeat(40)}` };
  const toHex = (a: string) => hexOf[a] ?? "41".padEnd(42, "0");
  const data = (to: string, units: bigint) => `a9059cbb${"0".repeat(24)}${to}${units.toString(16).padStart(64, "0")}`;
  const tx = (d: string, owner = hexOf[HOT], contract = hexOf[USDT]) => ({ raw_data: { contract: [{ parameter: { value: { data: d, owner_address: owner, contract_address: contract } } }] } });
  const plan = makeSignPlan();

  it("accepts exactly the approved transfer", () => {
    expect(transferMatches(tx(data("1".repeat(40), BigInt(49_000_000))), plan, HOT, toHex)).toBe(true);
  });

  it("refuses another address, amount, token or sender", () => {
    expect(transferMatches(tx(data("9".repeat(40), BigInt(49_000_000))), plan, HOT, toHex)).toBe(false);
    expect(transferMatches(tx(data("1".repeat(40), BigInt(49_000_001))), plan, HOT, toHex)).toBe(false);
    expect(transferMatches(tx(data("1".repeat(40), BigInt(49_000_000)), hexOf[HOT], hexOf[TO]), plan, HOT, toHex)).toBe(false);
    expect(transferMatches(tx(data("1".repeat(40), BigInt(49_000_000)), hexOf[TO]), plan, HOT, toHex)).toBe(false);
    expect(transferMatches(tx("deadbeef"), plan, HOT, toHex)).toBe(false);
    expect(transferMatches(undefined, plan, HOT, toHex)).toBe(false);
    expect(transferMatches({ raw_data: { contract: [{ parameter: { value: { data: data("1".repeat(40), BigInt(49_000_000)) } } }] } }, plan, HOT, toHex)).toBe(false);
  });

  it("names the network TronLink is on", () => {
    expect(networkOf("https://nile.trongrid.io")).toBe("nile");
    expect(networkOf("https://api.trongrid.io")).toBe("mainnet");
    expect(networkOf("https://api.shasta.trongrid.io")).toBe("other");
    expect(networkOf(undefined)).toBe("other");
    expect(networkName("nile")).toMatch(/Nile/);
    expect(networkName("mainnet")).toBe("Tron Mainnet");
    expect(networkName("other")).toBe("another network");
  });

  it("explains TronLink's answers", () => {
    expect(tronLinkError("Confirmation declined by user")).toMatch(/cancelled/);
    expect(tronLinkError(new Error("account balance is not sufficient"))).toMatch(/TRX/);
    expect(tronLinkError(new Error("CONTRACT_VALIDATE_ERROR"))).toMatch(/TronLink said: CONTRACT_VALIDATE_ERROR/);
    expect(tronLinkError(undefined)).toMatch(/didn't answer/);
  });
});
