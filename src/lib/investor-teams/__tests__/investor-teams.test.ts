import { teamEditErrors, teamEditInput, toTeamChanges, usernameError } from "@/lib/investor-teams/form";
import { eventBy, eventText, memberChanges, roleBadge, teamStatus, visibilityLabel } from "@/lib/investor-teams/labels";
import type { MemberVisibility, TeamEvent, TeamStatus } from "@/types/investor-teams";

const karim = { id: "u_1", username: "karim", fullName: "Karim" };
const nila = { id: "u_2", username: "nila", fullName: "Nila" };
const event = (e: Partial<TeamEvent>): TeamEvent => ({ id: "e", type: "joined", at: "2026-12-11T00:00:00Z", investor: karim, actor: { kind: "investor", id: "u_1", name: "karim" }, role: null, fields: [], previousLeader: null, ...e });
const current = { name: "Dhaka Tigers", slug: "dhaka-tigers", description: "", memberVisibility: "members" as const };

describe("team form", () => {
  it("sends only what changed, trimmed", () => {
    const input = teamEditInput(current);
    expect(toTeamChanges(input, current)).toEqual({});
    expect(toTeamChanges({ ...input, name: " Tigers ", slug: " TIGERS ", description: " Hi ", memberVisibility: "private" }, current)).toEqual({ name: "Tigers", slug: "tigers", description: "Hi", memberVisibility: "private" });
  });

  it("checks the changed fields", () => {
    expect(teamEditErrors({})).toEqual({});
    expect(teamEditErrors({ name: "Tigers", slug: "tigers_1", description: "x" })).toEqual({});
    expect(Object.keys(teamEditErrors({ name: "x", slug: "Bad Slug", description: "x".repeat(301) }))).toEqual(["name", "slug", "description"]);
    expect(usernameError("@karim")).toBeNull();
    expect(usernameError("@k")).toMatch(/username/);
    expect(usernameError(undefined)).toMatch(/username/);
  });
});

describe("team labels", () => {
  it("offers only what can be done to a member", () => {
    const of = (role: "leader" | "moderator" | "member", status: "active" | "frozen" = "active") => memberChanges({ role, status }).map((c) => c.value);
    expect(of("leader")).toEqual(["remove"]);
    expect(of("moderator")).toEqual(["leader", "member", "remove"]);
    expect(of("member")).toEqual(["leader", "moderator", "remove"]);
    expect(of("member", "frozen")).toEqual(["moderator", "remove"]);
    expect(memberChanges({ role: "leader", status: "active" })[0].effect).toMatch(/leads next/);
  });

  it("tells the history in words", () => {
    expect(eventText(event({}))).toBe("@karim joined");
    expect(eventText(event({ type: "created" }))).toBe("@karim started the team");
    expect(eventText(event({ type: "left" }))).toBe("@karim left");
    expect(eventText(event({ type: "removed", investor: null }))).toBe("Someone was removed");
    expect(eventText(event({ type: "role_changed", role: "moderator" }))).toBe("@karim became a moderator");
    expect(eventText(event({ type: "role_changed", role: "member" }))).toBe("@karim became a member");
    expect(eventText(event({ type: "leader_changed", previousLeader: nila }))).toBe("@karim became the leader after @nila");
    expect(eventText(event({ type: "leader_changed" }))).toBe("@karim became the leader");
    expect(eventText(event({ type: "updated", fields: ["slug", "logo", "extra"] }))).toBe("Changed the username, logo, extra");
    expect(eventText(event({ type: "updated" }))).toBe("Changed the team's details");
    expect(eventText(event({ type: "closed" }))).toBe("The team closed");
    expect(eventText(event({ type: "something_new" }))).toBe("something new");
  });

  it("says who did it, unless they did it themselves", () => {
    expect(eventBy(event({}))).toBeNull();
    expect(eventBy(event({ actor: { kind: "investor", id: "u_2", name: "nila" } }))).toBe("approved by @nila");
    expect(eventBy(event({ type: "removed", actor: { kind: "admin", id: "s_1", name: "Arif" } }))).toBe("by Arif (admin)");
    expect(eventBy(event({ actor: { kind: "system", id: "system", name: "System" } }))).toBe("automatically");
  });

  it("names statuses, roles and privacy, and copes with ones it doesn't know", () => {
    expect(teamStatus("closed").label).toBe("Closed");
    expect(teamStatus("x" as TeamStatus).label).toBe("Open");
    expect(roleBadge("moderator").label).toBe("Moderator");
    expect(visibilityLabel("public")).toBe("Everyone");
    expect(visibilityLabel("x" as MemberVisibility)).toBe("x");
  });
});
