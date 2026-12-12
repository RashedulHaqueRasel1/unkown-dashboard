/** @jest-environment jsdom */
import { updateProfile, uploadFile } from "@/actions/company/profile";
import { changeMemberRole, inviteMember, removeMember } from "@/actions/company/team";
import { useFileUpload, useProfileForm } from "@/hooks/company/useProfileForm";
import { useTeam } from "@/hooks/company/useTeam";
import { useHydrated } from "@/hooks/ui/useUi";
import { makeApiError, makeProfile, makeStoredFile, makeTeamMember } from "@/test/factories";
import { act, renderHook } from "@/test/render-hook";

jest.mock("@/actions/company/profile", () => ({ updateProfile: jest.fn(), uploadFile: jest.fn() }));
jest.mock("@/actions/company/team", () => ({ inviteMember: jest.fn(), changeMemberRole: jest.fn(), removeMember: jest.fn() }));
const router = { refresh: jest.fn(), push: jest.fn(), replace: jest.fn() };
jest.mock("next/navigation", () => ({ useRouter: () => router }));

const png = new File([new Uint8Array(10)], "logo.png", { type: "image/png" });
const pdf = new File([new Uint8Array(10)], "Registration.pdf", { type: "application/pdf" });

beforeEach(() => {
  jest.mocked(uploadFile).mockReset();
  router.refresh.mockReset();
});

describe("useFileUpload", () => {
  it("checks the file here, then uploads it", async () => {
    const { result } = renderHook(() => useFileUpload("logo"));
    await act(async () => {
      expect(await result.current.upload(null)).toBeNull();
    });
    await act(async () => {
      expect(await result.current.upload(pdf)).toBeNull();
    });
    expect(result.current.error).toMatch(/PNG, WebP or SVG/);
    expect(uploadFile).not.toHaveBeenCalled();

    jest.mocked(uploadFile).mockResolvedValueOnce({ ok: true, data: makeStoredFile({ purpose: "logo" }) });
    await act(async () => {
      expect(await result.current.upload(png)).toMatchObject({ purpose: "logo" });
    });
    const sent = jest.mocked(uploadFile).mock.calls[0][0];
    expect(sent.get("purpose")).toBe("logo");
    expect(result.current.error).toBeNull();
  });

  it("shows the server's reason when the upload fails", async () => {
    const { result } = renderHook(() => useFileUpload("document"));
    jest.mocked(uploadFile).mockResolvedValueOnce({ ok: false, error: makeApiError({ fields: { file: "Too big." } }) });
    await act(() => result.current.upload(pdf));
    expect(result.current.error).toBe("Too big.");
    jest.mocked(uploadFile).mockResolvedValueOnce({ ok: false, error: makeApiError({ message: "Down." }) });
    await act(() => result.current.upload(pdf));
    expect(result.current.error).toBe("Down.");
  });
});

describe("useProfileForm", () => {
  it("changes and removes the logo", async () => {
    const { result } = renderHook(() => useProfileForm(makeProfile()));
    expect(result.current.logoPreview).toBe("https://cdn.example/c/dhaka.png");
    jest.mocked(uploadFile).mockResolvedValueOnce({ ok: true, data: makeStoredFile({ id: "fil_new", url: "https://cdn.example/new.png", purpose: "logo" }) });
    await act(() => result.current.changeLogo(png));
    expect(result.current.values.logoFileId).toBe("fil_new");
    expect(result.current.logoPreview).toBe("https://cdn.example/new.png");

    await act(() => result.current.changeLogo(pdf));
    expect(result.current.logoError).toMatch(/PNG/);
    expect(result.current.values.logoFileId).toBe("fil_new");

    act(() => result.current.removeLogo());
    expect(result.current.values.logoFileId).toBeNull();
    expect(result.current.logoPreview).toBeNull();
  });

  it("adds documents with a title, or the file name, and removes them", async () => {
    const { result } = renderHook(() => useProfileForm(makeProfile({ documents: [] })));
    jest.mocked(uploadFile).mockResolvedValue({ ok: true, data: makeStoredFile({ id: "fil_a", name: "Registration.pdf" }) });
    act(() => result.current.setDocumentTitle("Trade licence"));
    await act(() => result.current.addDocument(pdf));
    expect(result.current.values.documents).toEqual([{ fileId: "fil_a", title: "Trade licence" }]);
    expect(result.current.documentTitle).toBe("");

    jest.mocked(uploadFile).mockResolvedValue({ ok: true, data: makeStoredFile({ id: "fil_b", name: "Registration.pdf" }) });
    await act(() => result.current.addDocument(pdf));
    expect(result.current.values.documents[1]).toEqual({ fileId: "fil_b", title: "Registration" });

    await act(() => result.current.addDocument(png));
    expect(result.current.values.documents).toHaveLength(2);

    act(() => result.current.removeDocument("fil_a"));
    expect(result.current.values.documents.map((d) => d.fileId)).toEqual(["fil_b"]);
  });

  it("sets fields, toggles countries and saves", async () => {
    jest.mocked(updateProfile).mockResolvedValue({ ok: true, data: makeProfile() });
    const { result } = renderHook(() => useProfileForm(makeProfile()));
    act(() => result.current.set("about")("New text."));
    act(() => result.current.editors.toggleCountry("GB"));
    act(() => result.current.editors.toggleCountry("AE"));
    expect(result.current.values.countries).toEqual(["BD", "AE"]);
    await act(() => result.current.submit());
    expect(updateProfile).toHaveBeenCalledWith(expect.objectContaining({ about: "New text.", countries: ["BD", "AE"] }));
    expect(result.current.saved).toEqual(makeProfile());
  });
});

describe("useTeam", () => {
  it("invites, changes roles and removes after confirming", async () => {
    jest.mocked(inviteMember).mockResolvedValue({ ok: true, data: makeTeamMember() });
    jest.mocked(changeMemberRole).mockResolvedValue({ ok: true, data: makeTeamMember() });
    jest.mocked(removeMember).mockResolvedValue({ ok: true, data: null });
    const { result } = renderHook(() => useTeam());

    act(() => result.current.invite.open());
    act(() => result.current.invite.setValue("email", "karim@dhakatea.example"));
    await act(() => result.current.invite.submit());
    expect(inviteMember).toHaveBeenCalledWith({ email: "karim@dhakatea.example", name: "", role: "member" });

    const member = makeTeamMember({ userId: "stf_8", role: "member" });
    await act(() => result.current.changeRole(member, "owner"));
    expect(changeMemberRole).toHaveBeenCalledWith("stf_8", "owner");

    await act(() => result.current.remove());
    expect(removeMember).not.toHaveBeenCalled();
    act(() => result.current.askToRemove(member));
    expect(result.current).toMatchObject({ confirmOpen: true, removingMember: member });
    await act(() => result.current.remove());
    expect(removeMember).toHaveBeenCalledWith("stf_8");
    expect(result.current.confirmOpen).toBe(false);

    act(() => result.current.askToRemove(member));
    act(() => result.current.cancelRemove());
    expect(result.current.confirmOpen).toBe(false);
  });

  it("shows why a change was refused", async () => {
    jest.mocked(changeMemberRole).mockResolvedValue({ ok: false, error: makeApiError({ message: "A company needs at least one owner." }) });
    jest.mocked(removeMember).mockResolvedValue({ ok: false, error: makeApiError({ message: "You can't remove yourself." }) });
    const { result } = renderHook(() => useTeam());
    await act(() => result.current.changeRole(makeTeamMember(), "member"));
    expect(result.current.error).toBe("A company needs at least one owner.");
    act(() => result.current.askToRemove(makeTeamMember()));
    await act(() => result.current.remove());
    expect(result.current.error).toBe("You can't remove yourself.");
  });
});

describe("useHydrated", () => {
  it("is true once rendered in the browser", () => {
    const { result } = renderHook(() => useHydrated());
    expect(result.current).toBe(true);
  });
});
