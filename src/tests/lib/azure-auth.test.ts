/**
 * @jest-environment node
 */

import { AUTH_CONFIG } from "@/utils/constants";

// Helper to set required env vars
const setAzureEnv = () => {
  process.env.API_TENANT_ID = "tenant-123";
  process.env.API_CLIENT_ID = "client-123";
  process.env.API_CLIENT_SECRET = "secret-abc";
  process.env.API_AUDIENCE = "api-audience";
};

// Basic AbortController mock for Node test envs that might not have it
declare const global: any;

beforeAll(() => {
  if (!global.AbortController) {
    class MockAbortController {
      signal: object;
      constructor() {
        this.signal = {};
      }
      abort() {
        // no-op
      }
    }
    global.AbortController = MockAbortController;
  }
});

describe("getAzureToken", () => {
  const originalEnv = { ...process.env };
  const originalFetch = global.fetch;
  const originalNow = Date.now;

  beforeEach(() => {
    jest.resetModules();
    process.env = { ...originalEnv };
    global.fetch = jest.fn();
    // Make time deterministic
    let now = 1_700_000_000_000;
    Date.now = jest.fn(() => now) as unknown as typeof Date.now;
  });

  afterEach(() => {
    process.env = originalEnv;
    global.fetch = originalFetch;
    Date.now = originalNow;
  });

  it("throws when Azure env vars are missing", async () => {
    delete process.env.API_TENANT_ID;
    delete process.env.API_CLIENT_ID;
    delete process.env.API_CLIENT_SECRET;
    delete process.env.API_AUDIENCE;

    const { getAzureToken } = await import("@/lib/azure-auth");

    await expect(getAzureToken()).rejects.toThrow(
      "Azure AD environment variables not configured",
    );

    expect(global.fetch).not.toHaveBeenCalled();
  });

  it("requests a new token and caches it on success", async () => {
    setAzureEnv();

    const accessToken = "token-123";
    const expiresIn = 3600; // seconds

    (global.fetch as jest.Mock).mockResolvedValue({
      ok: true,
      json: async () => ({ access_token: accessToken, expires_in: expiresIn }),
    });

    const { getAzureToken } = await import("@/lib/azure-auth");

    const first = await getAzureToken();
    const second = await getAzureToken();

    expect(first).toBe(accessToken);
    expect(second).toBe(accessToken);
    expect(global.fetch).toHaveBeenCalledTimes(1);

    const tokenUrl = `${AUTH_CONFIG.azureLoginBaseUrl}/${process.env.API_TENANT_ID}${AUTH_CONFIG.azureTokenPath}`;

    expect(global.fetch).toHaveBeenCalledWith(
      tokenUrl,
      expect.objectContaining({
        method: "POST",
      }),
    );
  });

  it("rethrows non-AbortError failures", async () => {
    setAzureEnv();

    const genericError = new Error("network failure");

    (global.fetch as jest.Mock).mockRejectedValue(genericError);

    const { getAzureToken } = await import("@/lib/azure-auth");

    await expect(getAzureToken()).rejects.toThrow("network failure");
  });
});
