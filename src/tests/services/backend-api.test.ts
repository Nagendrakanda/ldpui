/**
 * @jest-environment node
 */

import { CONTENTFUL_ENDPOINTS } from "@/utils/constants";

jest.mock("@/lib/azure-auth", () => ({
  getAzureToken: jest.fn().mockResolvedValue("fake-azure-token"),
}));

// Basic AbortController mock for Node test envs that might not have it
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const globalAny: any = globalThis;

beforeAll(() => {
  if (!globalAny.AbortController) {
    class MockAbortController {
      signal: object;
      constructor() {
        this.signal = {};
      }
      abort() {
        // no-op
      }
    }
    globalAny.AbortController = MockAbortController;
  }
});

describe("backend-api", () => {
  const originalEnv = { ...process.env };
  const originalFetch = globalAny.fetch;

  beforeEach(() => {
    jest.resetModules();
    process.env = {
      ...originalEnv,
      API_BASE_URL: "https://backend.example.com",
    };
    globalAny.fetch = jest.fn();
  });

  afterEach(() => {
    process.env = originalEnv;
    globalAny.fetch = originalFetch;
  });

  it("throws when API_BASE_URL is not configured", async () => {
    delete process.env.API_BASE_URL;

    const { backendApi } = await import("@/services/backend-api");

    await expect(backendApi.getMasterPages()).rejects.toThrow(
      "API_BASE_URL not configured",
    );

    expect(globalAny.fetch).not.toHaveBeenCalled();
  });

  it("calls backend with Azure token and returns JSON on success", async () => {
    const jsonResponse = { data: "ok" };

    (globalAny.fetch as jest.Mock).mockResolvedValue({
      ok: true,
      json: async () => jsonResponse,
    });

    const { backendApi } = await import("@/services/backend-api");

    const result = await backendApi.getMasterPages();

    expect(globalAny.fetch).toHaveBeenCalledTimes(1);

    const expectedUrl = `${process.env.API_BASE_URL}${CONTENTFUL_ENDPOINTS.getMasterPages}`;

    expect(globalAny.fetch).toHaveBeenCalledWith(
      expectedUrl,
      expect.objectContaining({
        method: "GET",
        headers: expect.objectContaining({
          "Content-Type": "application/json",
          Authorization: "Bearer fake-azure-token",
        }),
        cache: "no-store",
      }),
    );

    expect(result).toEqual(jsonResponse);
  });

  it("uses getMasterPersonas endpoint helper", async () => {
    (globalAny.fetch as jest.Mock).mockResolvedValue({
      ok: true,
      json: async () => ({ personas: [] }),
    });

    const { backendApi } = await import("@/services/backend-api");

    await backendApi.getMasterPersonas();

    const expectedUrl = `${process.env.API_BASE_URL}${CONTENTFUL_ENDPOINTS.getMasterPersona}`;

    expect(globalAny.fetch).toHaveBeenCalledWith(
      expectedUrl,
      expect.any(Object),
    );
  });

  it("throws a descriptive error when backend responds with non-ok status", async () => {
    (globalAny.fetch as jest.Mock).mockResolvedValue({
      ok: false,
      status: 502,
      json: async () => ({}),
    });

    const { backendApi } = await import("@/services/backend-api");

    await expect(backendApi.getMasterPages()).rejects.toThrow(
      "Backend API request failed: 502",
    );
  });

  it("converts AbortError into a timeout error", async () => {
    const abortError = new Error("aborted");
    abortError.name = "AbortError";

    (globalAny.fetch as jest.Mock).mockRejectedValue(abortError);

    const { backendApi } = await import("@/services/backend-api");

    await expect(backendApi.getMasterPages()).rejects.toThrow(
      "Backend API request timed out",
    );
  });

  it("rethrows non-AbortError failures", async () => {
    const genericError = new Error("network failure");

    (globalAny.fetch as jest.Mock).mockRejectedValue(genericError);

    const { backendApi } = await import("@/services/backend-api");

    await expect(backendApi.getMasterPages()).rejects.toThrow(
      "network failure",
    );
  });
});
