import {
  actionLabel,
  adjustErrors,
  adjustSummary,
  closeBlocker,
  editErrors,
  editInput,
  isActiveNow,
  isPhone,
  nextInQueue,
  noteError,
  rejectErrors,
  signedCents,
  toInvestorChanges,
  toRejection,
} from "@/lib/investors/form";
import { investorStatus, kycStatus, kycWaitTone, redoStepLabel, waitingHoursText } from "@/lib/investors/labels";
import { makeInvestor } from "@/test/factories";

describe("investor labels", () => {
  it("names statuses, falling back to the first", () => {
    expect(investorStatus("frozen")).toMatchObject({ label: "On hold", tone: "danger" });
    expect(investorStatus("gone" as never).label).toBe("Active");
    expect(kycStatus("pending").label).toBe("Waiting");
    expect(kycStatus("odd" as never).label).toBe("Not started");
    expect(redoStepLabel("selfie")).toBe("Selfie");
    expect(redoStepLabel("odd" as never)).toBe("ID document");
  });

  it("colours and words the wait", () => {
    expect(kycWaitTone(3)).toBe("neutral");
    expect(kycWaitTone(12)).toBe("caution");
    expect(kycWaitTone(21)).toBe("danger");
    expect(waitingHoursText(5)).toBe("5h");
    expect(waitingHoursText(24)).toBe("1 day");
    expect(waitingHoursText(50)).toBe("2 days 2h");
  });
});

describe("editing an investor", () => {
  const investor = makeInvestor();

  it("sends only what changed, tidied", () => {
    const input = editInput(investor);
    expect(input).toEqual({ fullName: "Amina Rahman", email: "amina@gmail.com", phone: "+880 1712 345678", country: "BD", reason: "" });
    expect(toInvestorChanges(input, investor)).toEqual({});
    expect(toInvestorChanges({ ...input, fullName: " Amina R. ", email: "NEW@Gmail.com ", phone: "+880 1812 000000", country: "in" }, investor)).toEqual({
      fullName: "Amina R.",
      email: "new@gmail.com",
      phone: "+880 1812 000000",
      country: "IN",
    });
    expect(editInput(makeInvestor({ email: null, phone: null, country: null }))).toMatchObject({ email: "", phone: "", country: "" });
  });

  it("checks the changed fields", () => {
    expect(editErrors({})).toEqual({});
    expect(editErrors({ fullName: " ", email: "nope", phone: "123", country: "Bangla" })).toEqual({
      fullName: expect.any(String),
      email: expect.any(String),
      phone: expect.any(String),
      country: expect.any(String),
    });
    expect(editErrors({ fullName: "x".repeat(121) }).fullName).toMatch(/120/);
    expect(isPhone("+880 1712-345678")).toBe(true);
    expect(isPhone("01712345678")).toBe(false);
  });
});

describe("rejecting an identity check", () => {
  it("takes a listed reason, or the admin's own words with a step", () => {
    expect(rejectErrors({ reasonCode: "", reason: "", redoStep: "" })).toEqual({ reasonCode: expect.any(String) });
    expect(rejectErrors({ reasonCode: "document_blurry", reason: "", redoStep: "" })).toEqual({});
    expect(rejectErrors({ reasonCode: "custom", reason: " ", redoStep: "" })).toEqual({ reason: expect.any(String), redoStep: expect.any(String) });
    expect(rejectErrors({ reasonCode: "custom", reason: "x".repeat(201), redoStep: "selfie" })).toEqual({ reason: expect.stringMatching(/200/) });
    expect(toRejection({ reasonCode: "document_blurry", reason: "ignored", redoStep: "selfie" })).toEqual({ reasonCode: "document_blurry", reason: null, redoStep: null });
    expect(toRejection({ reasonCode: "custom", reason: " Your selfie is dark. ", redoStep: "selfie" })).toEqual({ reasonCode: null, reason: "Your selfie is dark.", redoStep: "selfie" });
    expect(toRejection({ reasonCode: "custom", reason: "x", redoStep: "" })).toMatchObject({ redoStep: null });
  });
});

describe("adjusting a balance", () => {
  it("takes a signed amount typed twice, never below zero", () => {
    expect(adjustErrors({ amount: "", confirmAmount: "", reason: "" }, 65000)).toEqual({ amountCents: expect.any(String) });
    expect(adjustErrors({ amount: "0", confirmAmount: "0", reason: "" }, 65000)).toEqual({ amountCents: expect.any(String) });
    expect(adjustErrors({ amount: "-700.00", confirmAmount: "-700.00", reason: "" }, 65000)).toEqual({ amountCents: expect.stringMatching(/\$650\.00/) });
    expect(adjustErrors({ amount: "50", confirmAmount: "5", reason: "" }, 65000)).toEqual({ confirmAmountCents: expect.any(String) });
    expect(adjustErrors({ amount: "-20.00", confirmAmount: "-20", reason: "" }, 65000)).toEqual({});
  });

  it("says what will happen", () => {
    expect(adjustSummary({ amount: "50", confirmAmount: "", reason: "" }, 65000)).toBe("Adds $50.00 to Available: $650.00 becomes $700.00.");
    expect(adjustSummary({ amount: "-20", confirmAmount: "", reason: "" }, 65000)).toBe("Takes $20.00 from Available: $650.00 becomes $630.00.");
    expect(adjustSummary({ amount: "-900", confirmAmount: "", reason: "" }, 65000)).toBeNull();
    expect(adjustSummary({ amount: "x", confirmAmount: "", reason: "" }, 65000)).toBeNull();
    expect(signedCents(-2000)).toBe("−$20.00");
    expect(signedCents(5000)).toBe("+$50.00");
  });
});

describe("other investor rules", () => {
  it("knows when an account can close", () => {
    expect(closeBlocker(makeInvestor())).toMatch(/\$5,240\.00/);
    const empty = makeInvestor();
    expect(closeBlocker({ wallet: { ...empty.wallet, totalCents: 0 }, portfolio: empty.portfolio })).toMatch(/running/);
    expect(closeBlocker({ wallet: { ...empty.wallet, totalCents: 0 }, portfolio: { ...empty.portfolio, investedNowCents: 0 } })).toBeNull();
  });

  it("checks notes, devices, activity and the queue order", () => {
    expect(noteError(" ")).toMatch(/Write/);
    expect(noteError("x".repeat(2001))).toMatch(/2,000/);
    expect(noteError("Called.")).toBeNull();
    const now = Date.parse("2026-12-01T15:03:00Z");
    expect(isActiveNow("2026-12-01T15:00:00Z", now)).toBe(true);
    expect(isActiveNow("2026-12-01T14:00:00Z", now)).toBe(false);
    expect(actionLabel("investor.freeze")).toBe("Freeze");
    expect(actionLabel("kyc.view_images")).toBe("View images");
    expect(actionLabel("login")).toBe("Login");
    expect(actionLabel("investor.")).toBe("investor.");
    expect(nextInQueue(["a", "b", "c"], "b")).toBe("c");
    expect(nextInQueue(["a", "b", "c"], "c")).toBe("a");
    expect(nextInQueue(["a", "b"], "z")).toBe("a");
    expect(nextInQueue(["a"], "a")).toBeNull();
  });
});
