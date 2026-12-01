import { apiBaseUrl, isApiConfigured } from "@/lib/api/config";

describe("apiBaseUrl", () => {
  const original = process.env.API_BASE_URL;
  afterEach(() => {
    if (original === undefined) delete process.env.API_BASE_URL;
    else process.env.API_BASE_URL = original;
  });

  it("is null when API_BASE_URL is unset or blank", () => {
    delete process.env.API_BASE_URL;
    expect(apiBaseUrl()).toBeNull();
    expect(isApiConfigured()).toBe(false);

    process.env.API_BASE_URL = "   ";
    expect(apiBaseUrl()).toBeNull();
  });

  it("drops trailing slashes", () => {
    process.env.API_BASE_URL = "https://api.example.test/v1//";
    expect(apiBaseUrl()).toBe("https://api.example.test/v1");
    expect(isApiConfigured()).toBe(true);
  });
});
