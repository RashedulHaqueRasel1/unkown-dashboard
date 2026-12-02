import { ADMIN_QUERY, NAME_MAX, inviteErrors, statusDone } from "@/lib/admins/labels";

describe("inviteErrors", () => {
  it("passes a name and an email", () => {
    expect(inviteErrors({ name: "Nabila", email: "nabila@example.com" })).toEqual({});
  });

  it("asks for both, and keeps the name short", () => {
    expect(inviteErrors({ name: " ", email: "nope" })).toEqual({ name: "Enter their name.", email: expect.stringMatching(/email address/) });
    expect(inviteErrors(null)).toMatchObject({ name: expect.any(String), email: expect.any(String) });
    expect(inviteErrors({ name: "x".repeat(NAME_MAX + 1), email: "a@b.co" })).toEqual({ name: expect.stringMatching(/under 100/) });
  });
});

describe("admin labels", () => {
  it("filters by status only", () => {
    expect(ADMIN_QUERY).toEqual({ statuses: ["active", "invited", "suspended"], sorts: [] });
  });

  it("says what a status change did", () => {
    expect(statusDone("Nabila", true)).toBe("Nabila is suspended and signed out everywhere.");
    expect(statusDone("Nabila", false)).toBe("Nabila can sign in again.");
  });
});
