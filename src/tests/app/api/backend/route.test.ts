import { API_ERROR_TEXTS, PROXY_CONFIG } from "@/utils/constants";

jest.mock("next/server", () => ({
  NextResponse: {
    json: (body: any, init?: { status?: number }) => {
      const status = init?.status ?? 200;
      return {
        status,
        json: async () => body,
      } as any;
    },
  },
  NextRequest: {},
}));

jest.mock("@/lib/azure-auth", () => ({
  getAzureToken: jest.fn(),
}));

jest.mock("@/services/formSubmit.service", () => ({
  logApiError: jest.fn(),
}));

const getAzureAuthMock = () => jest.requireMock("@/lib/azure-auth");

const getFormSubmitMock = () =>
  jest.requireMock("@/services/formSubmit.service");

async function loadRouteModule() {
  return await import("@/app/api/backend/[...path]/route");
}

describe("/api/backend/[...path] route", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.resetModules();

    const { getAzureToken } = getAzureAuthMock();
    getAzureToken.mockReset();
    getAzureToken.mockResolvedValue("mock-token");

    (globalThis as any).fetch = jest.fn();
  });

  afterEach(() => {
    delete (globalThis as any).fetch;
  });

  it("returns 500 when API_BASE_URL is not configured", async () => {
    delete process.env.API_BASE_URL;

    const { GET } = await loadRouteModule();

    const res = await GET(
      {} as any,
      {
        params: Promise.resolve({ path: ["test"] }),
      } as any,
    );

    expect(res.status).toBe(500);
    const body = await res.json();
    expect(body.error).toBe(API_ERROR_TEXTS.backendNotConfigured);
  });

  it("returns 400 when path segments are missing", async () => {
    process.env.API_BASE_URL = "https://backend.example.com";

    const { GET } = await loadRouteModule();

    const res = await GET(
      {} as any,
      {
        params: Promise.resolve({ path: [] }),
      } as any,
    );

    expect(res.status).toBe(400);
    const body = await res.json();
    expect(body.error).toBe(API_ERROR_TEXTS.apiPathRequired);
  });

  it("rejects invalid path segments (path traversal)", async () => {
    process.env.API_BASE_URL = "https://backend.example.com";

    const { GET } = await loadRouteModule();

    const res = await GET(
      {} as any,
      {
        params: Promise.resolve({ path: ["..", "valid"] }),
      } as any,
    );

    expect(res.status).toBe(400);
    const body = await res.json();
    expect(body.error).toBe(API_ERROR_TEXTS.invalidPathSegments);
  });

  it("returns 413 when POST body exceeds configured size limit", async () => {
    process.env.API_BASE_URL = "https://backend.example.com";

    const { POST } = await loadRouteModule();

    const largeBody = "x".repeat(PROXY_CONFIG.requestBodyLimitBytes + 1);
    const request: any = {
      text: jest.fn().mockResolvedValue(largeBody),
    };

    const res = await POST(request, {
      params: Promise.resolve({ path: ["api", "submit"] }),
    } as any);

    expect(request.text).toHaveBeenCalledTimes(1);
    expect(res.status).toBe(413);
    const body = await res.json();
    expect(body.error).toBe(API_ERROR_TEXTS.requestBodyTooLarge);
  });

  it("proxies GET requests to the backend and returns JSON", async () => {
    process.env.API_BASE_URL = "https://backend.example.com/";

    const upstreamResponse = {
      status: 200,
      headers: {
        get: () => "application/json",
      },
      text: jest.fn().mockResolvedValue('{"ok":true}'),
    } as any;

    (globalThis as any).fetch = jest.fn().mockResolvedValue(upstreamResponse);

    const { GET } = await loadRouteModule();

    const res = await GET(
      {} as any,
      {
        params: Promise.resolve({ path: ["foo", "bar"] }),
      } as any,
    );

    expect((globalThis as any).fetch).toHaveBeenCalledTimes(1);
    const [url, options] = (globalThis as any).fetch.mock.calls[0];
    expect(url).toBe("https://backend.example.com/api/foo/bar");
    expect(options.method).toBe("GET");
    expect(options.headers.Authorization).toBe("Bearer mock-token");

    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body).toEqual({ ok: true });
  });

  it("proxies POST requests to the backend with body and returns JSON", async () => {
    process.env.API_BASE_URL = "https://backend.example.com";

    const upstreamResponse = {
      status: 201,
      headers: {
        get: () => "application/json",
      },
      text: jest.fn().mockResolvedValue('{"created":true}'),
    } as any;

    (globalThis as any).fetch = jest.fn().mockResolvedValue(upstreamResponse);

    const bodyText = '{"name":"Test"}';
    const request: any = {
      text: jest.fn().mockResolvedValue(bodyText),
    };

    const { POST } = await loadRouteModule();

    const res = await POST(request, {
      params: Promise.resolve({ path: ["api", "create"] }),
    } as any);

    expect((globalThis as any).fetch).toHaveBeenCalledTimes(1);
    const [url, options] = (globalThis as any).fetch.mock.calls[0];
    expect(url).toBe("https://backend.example.com/api/api/create");
    expect(options.method).toBe("POST");
    expect(options.headers["Content-Type"]).toBe("application/json");
    expect(options.body).toBe(bodyText);

    expect(res.status).toBe(201);
    const body = await res.json();
    expect(body).toEqual({ created: true });
  });

  it("maps backend HTML responses (content-type text/html) to a JSON error", async () => {
    process.env.API_BASE_URL = "https://backend.example.com";

    const upstreamResponse = {
      status: 502,
      headers: {
        get: () => "text/html; charset=utf-8",
      },
      text: jest.fn().mockResolvedValue("<html><body>Error</body></html>"),
    } as any;

    (globalThis as any).fetch = jest.fn().mockResolvedValue(upstreamResponse);

    const { GET } = await loadRouteModule();

    const res = await GET(
      {} as any,
      {
        params: Promise.resolve({ path: ["html", "error"] }),
      } as any,
    );

    expect(res.status).toBe(502);
    const body = await res.json();
    expect(body.error).toBe("Backend returned an error page");
  });

  it("maps backend HTML responses detected by <!DOCTYPE> prefix to a JSON error", async () => {
    process.env.API_BASE_URL = "https://backend.example.com";

    const upstreamResponse = {
      status: 500,
      headers: {
        get: () => "application/json",
      },
      text: jest
        .fn()
        .mockResolvedValue("<!DOCTYPE html><html><body>Oops</body></html>"),
    } as any;

    (globalThis as any).fetch = jest.fn().mockResolvedValue(upstreamResponse);

    const { GET } = await loadRouteModule();

    const res = await GET(
      {} as any,
      {
        params: Promise.resolve({ path: ["doctype", "error"] }),
      } as any,
    );

    expect(res.status).toBe(500);
    const body = await res.json();
    expect(body.error).toBe("Backend returned an error page");
  });

  it("maps backend HTML responses detected by <html> prefix to a JSON error", async () => {
    process.env.API_BASE_URL = "https://backend.example.com";

    const upstreamResponse = {
      status: 500,
      headers: {
        get: () => "application/json",
      },
      text: jest.fn().mockResolvedValue("<html><body>Oops</body></html>"),
    } as any;

    (globalThis as any).fetch = jest.fn().mockResolvedValue(upstreamResponse);

    const { GET } = await loadRouteModule();

    const res = await GET(
      {} as any,
      {
        params: Promise.resolve({ path: ["html-prefix", "error"] }),
      } as any,
    );

    expect(res.status).toBe(500);
    const body = await res.json();
    expect(body.error).toBe("Backend returned an error page");
  });

  it("returns a structured error when backend responds with invalid JSON", async () => {
    process.env.API_BASE_URL = "https://backend.example.com";

    const upstreamResponse = {
      status: 200,
      headers: {
        get: () => "application/json",
      },
      text: jest.fn().mockResolvedValue("not-json"),
    } as any;

    (globalThis as any).fetch = jest.fn().mockResolvedValue(upstreamResponse);

    const { GET } = await loadRouteModule();

    const res = await GET(
      {} as any,
      {
        params: Promise.resolve({ path: ["bad", "json"] }),
      } as any,
    );

    // Route preserves the upstream status code on parse errors
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.error).toBe("Invalid JSON response from backend");
  });

  it("handles empty backend responses as null JSON", async () => {
    process.env.API_BASE_URL = "https://backend.example.com";

    const upstreamResponse = {
      status: 204,
      headers: {
        get: () => "application/json",
      },
      text: jest.fn().mockResolvedValue(""),
    } as any;

    (globalThis as any).fetch = jest.fn().mockResolvedValue(upstreamResponse);

    const { GET } = await loadRouteModule();

    const res = await GET(
      {} as any,
      {
        params: Promise.resolve({ path: ["no", "content"] }),
      } as any,
    );

    expect(res.status).toBe(204);
    const body = await res.json();
    expect(body).toBeNull();
  });

  it("logs and returns a 500 error when the upstream fetch fails", async () => {
    process.env.API_BASE_URL = "https://backend.example.com";

    const fetchError = new Error("network failure");
    (globalThis as any).fetch = jest.fn().mockRejectedValue(fetchError);

    const { GET } = await loadRouteModule();

    const res = await GET(
      {} as any,
      {
        params: Promise.resolve({ path: ["timeout", "case"] }),
      } as any,
    );

    expect((globalThis as any).fetch).toHaveBeenCalledTimes(1);

    const { logApiError } = getFormSubmitMock();
    expect(logApiError.mock.calls.length).toBeGreaterThanOrEqual(2);

    expect(res.status).toBe(500);
    const body = await res.json();
    expect(body.error).toBe("Request failed");
  });

  it("logs and returns 500 when getAzureToken throws", async () => {
    process.env.API_BASE_URL = "https://backend.example.com";

    const { getAzureToken } = getAzureAuthMock();
    getAzureToken.mockRejectedValueOnce(new Error("Token error"));

    const { GET } = await loadRouteModule();

    const res = await GET(
      {} as any,
      {
        params: Promise.resolve({ path: ["token", "error"] }),
      } as any,
    );

    expect((globalThis as any).fetch).not.toHaveBeenCalled();

    const { logApiError } = getFormSubmitMock();
    expect(logApiError.mock.calls.length).toBeGreaterThanOrEqual(1);

    expect(res.status).toBe(500);
    const body = await res.json();
    expect(body.error).toBe("Request failed");
  });
});
