import { errors, invalid } from "@/lib/api/errors";

describe("errors", () => {
  it("reports a missing backend as 503", () => {
    expect(errors.notConfigured()).toMatchObject({ code: "api_not_configured", status: 503 });
  });

  it("reports network and timeout failures with status 0", () => {
    expect(errors.network()).toMatchObject({ code: "network_error", status: 0 });
    expect(errors.timeout()).toMatchObject({ code: "timeout", status: 0 });
  });

  it("tells server errors apart from other unexpected responses", () => {
    expect(errors.unexpected(502)).toMatchObject({ code: "server_error", status: 502 });
    expect(errors.unexpected(418)).toMatchObject({ code: "unexpected_response", status: 418 });
  });

  it("gives every error a message the user can read", () => {
    for (const e of [errors.notConfigured(), errors.network(), errors.timeout(), errors.unexpected(500)]) {
      expect(e.message.length).toBeGreaterThan(10);
    }
  });
});

describe("invalid", () => {
  it("builds a 422 with the field messages", () => {
    const fields = { email: "Bad email.", password: "Too short." };
    expect(invalid(fields)).toEqual({ code: "validation_failed", message: "Bad email.", fields, status: 422 });
  });

  it("falls back to a general message with no fields", () => {
    expect(invalid({}).message).toBe("Please check the highlighted fields.");
  });
});
