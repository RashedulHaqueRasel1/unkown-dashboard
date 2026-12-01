import { updateProfile, uploadFile } from "@/actions/company/profile";
import { changeMemberRole, inviteMember, removeMember } from "@/actions/company/team";
import { profileToInput } from "@/lib/companies/profile";
import { apiMock, useApiMock } from "@/test/api-mock";
import { makeProfile, makeStoredFile, makeTeamMember } from "@/test/factories";

jest.mock("@/actions/universal-api");
jest.mock("@/lib/api/config", () => ({ isApiConfigured: () => true }));

const pdf = (size = 100) => new File([new Uint8Array(size)], "registration.pdf", { type: "application/pdf" });
const form = (entries: Record<string, string | File>) => {
  const f = new FormData();
  for (const [k, v] of Object.entries(entries)) f.set(k, v);
  return f;
};

describe("updateProfile", () => {
  useApiMock();

  it("sends the profile's fields", async () => {
    apiMock.succeedsWith(makeProfile());
    await expect(updateProfile(profileToInput(makeProfile()))).resolves.toEqual({ ok: true, data: makeProfile() });
    expect(apiMock.lastCall()).toMatchObject({ endpoint: "/company/profile", method: "PATCH", data: { name: "Dhaka Tea Co", valuationCents: 420000000 } });
  });

  it("checks the fields first, and explains a suspended company", async () => {
    await expect(updateProfile({ ...profileToInput(makeProfile()), employees: "many" })).resolves.toMatchObject({ error: { fields: { employees: expect.any(String) } } });
    expect(apiMock.callCount()).toBe(0);
    apiMock.failsWith({ code: "company_suspended" }, 403);
    await expect(updateProfile(profileToInput(makeProfile()))).resolves.toMatchObject({ error: { message: expect.stringMatching(/suspended/) } });
  });
});

describe("uploadFile", () => {
  useApiMock();

  it("uploads a checked file as multipart", async () => {
    apiMock.succeedsWith(makeStoredFile(), 201);
    await expect(uploadFile(form({ purpose: "document", file: pdf() }))).resolves.toEqual({ ok: true, data: makeStoredFile() });
    const call = apiMock.lastCall();
    expect(call).toMatchObject({ endpoint: "/company/files", method: "POST" });
    expect((call.data as FormData).get("purpose")).toBe("document");
    expect((call.data as FormData).get("file")).toBeInstanceOf(File);
  });

  it("refuses a missing purpose, a missing file, or the wrong type", async () => {
    await expect(uploadFile(form({ file: pdf() }))).resolves.toMatchObject({ error: { fields: { file: "Choose what this file is for." } } });
    await expect(uploadFile(form({ purpose: "document" }))).resolves.toMatchObject({ error: { fields: { file: "Choose a file." } } });
    await expect(uploadFile(form({ purpose: "logo", file: pdf() }))).resolves.toMatchObject({ error: { fields: { file: expect.stringMatching(/PNG, WebP or SVG/) } } });
    expect(apiMock.callCount()).toBe(0);
  });
});

describe("team", () => {
  useApiMock();

  it("invites someone with a role", async () => {
    await expect(inviteMember({ email: "x", name: " ", role: "boss" as never })).resolves.toMatchObject({ error: { fields: { email: expect.any(String), name: expect.any(String), role: expect.any(String) } } });
    apiMock.succeedsWith(makeTeamMember({ status: "invited" }), 201);
    await inviteMember({ email: " Karim@DhakaTea.example ", name: " Karim ", role: "member" });
    expect(apiMock.lastCall()).toEqual({ endpoint: "/company/team/invites", method: "POST", data: { email: "karim@dhakatea.example", name: "Karim", role: "member" } });
  });

  it("explains an email already on a team", async () => {
    apiMock.failsWith({ code: "email_in_use" }, 409);
    await expect(inviteMember({ email: "a@b.co", name: "A", role: "owner" })).resolves.toMatchObject({ error: { message: expect.stringMatching(/another company's team/) } });
  });

  it("changes a role and removes someone", async () => {
    await expect(changeMemberRole("", "owner")).resolves.toMatchObject({ error: { code: "not_found" } });
    await expect(changeMemberRole("stf_7", "boss" as never)).resolves.toMatchObject({ error: { fields: { role: expect.any(String) } } });
    apiMock.succeedsWith(makeTeamMember({ role: "member" }));
    await changeMemberRole("stf_7", "member");
    expect(apiMock.lastCall()).toEqual({ endpoint: "/company/team/stf_7", method: "PATCH", data: { role: "member" } });

    await expect(removeMember("")).resolves.toMatchObject({ error: { code: "not_found" } });
    apiMock.succeedsWith(undefined, 204);
    await expect(removeMember("stf_7")).resolves.toEqual({ ok: true, data: null });
    expect(apiMock.lastCall()).toMatchObject({ endpoint: "/company/team/stf_7", method: "DELETE" });
  });
});
