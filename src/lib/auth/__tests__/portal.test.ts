import { isPublicPath, kindFor, portalFromHost, safeRedirect, signInPathFor } from "@/lib/auth/portal";
import { codeError } from "@/lib/auth/messages";

describe("portalFromHost", () => {
  it("reads the portal from the first part of the address", () => {
    expect(portalFromHost("adminzx.vestora.example")).toBe("admin");
    expect(portalFromHost("company.vestora.example")).toBe("company");
    expect(portalFromHost("COMPANY.localhost:3200")).toBe("company");
    expect(portalFromHost("adminzx.localhost:3200")).toBe("admin");
  });

  it("uses DEFAULT_PORTAL for any other host, and admin without it", () => {
    expect(portalFromHost("localhost:3200", "company")).toBe("company");
    expect(portalFromHost("localhost:3200", "admin")).toBe("admin");
    expect(portalFromHost("localhost:3200", undefined)).toBe("admin");
    expect(portalFromHost(null, "nonsense")).toBe("admin");
  });

  it("maps each portal to the account kind it accepts", () => {
    expect(kindFor("admin")).toBe("admin");
    expect(kindFor("company")).toBe("company_user");
  });
});

describe("safeRedirect", () => {
  it("follows same-site paths only", () => {
    expect(safeRedirect("/withdrawals?status=waiting")).toBe("/withdrawals?status=waiting");
    expect(safeRedirect("https://evil.example")).toBe("/");
    expect(safeRedirect("//evil.example")).toBe("/");
    expect(safeRedirect("/\\evil.example")).toBe("/");
    expect(safeRedirect(null)).toBe("/");
    expect(safeRedirect(undefined, "/inbox")).toBe("/inbox");
  });
});

describe("signInPathFor", () => {
  it("comes back to the page afterwards, but not for the dashboard", () => {
    expect(signInPathFor("/")).toBe("/login");
    expect(signInPathFor("/investors", "?q=amina")).toBe("/login?redirect=%2Finvestors%3Fq%3Damina");
  });
});

describe("isPublicPath", () => {
  it("opens sign-in and invites only", () => {
    expect(isPublicPath("/login")).toBe(true);
    expect(isPublicPath("/invite/abc")).toBe(true);
    expect(isPublicPath("/")).toBe(false);
    expect(isPublicPath("/loginx")).toBe(false);
    expect(isPublicPath("/invite")).toBe(false);
  });
});

describe("codeError", () => {
  it("says how many tries are left on a wrong code", () => {
    expect(codeError({ code: "invalid_code", message: "x", attemptsLeft: 3 }).message).toMatch(/3 tries left\.$/);
    expect(codeError({ code: "invalid_code", message: "x", attemptsLeft: 1 }).message).toMatch(/1 try left\.$/);
    expect(codeError({ code: "invalid_code", message: "x" }).message).toMatch(/try again\.$/);
  });

  it("sends the person back to sign in when the challenge is over", () => {
    expect(codeError({ code: "invalid_code", message: "x", attemptsLeft: 0 })).toMatchObject({ restart: true });
    expect(codeError({ code: "challenge_expired", message: "x" })).toMatchObject({ restart: true });
    expect(codeError({ code: "too_many_attempts", message: "x" })).toMatchObject({ restart: true });
  });

  it("leaves other errors as they are", () => {
    const error = { code: "network_error", message: "Offline." };
    expect(codeError(error)).toBe(error);
  });
});
