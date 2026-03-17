import {
  callSubmitAPI,
  submitExceptionLog,
} from "@/services/formSubmit.service";
import { FormSubmitPayload, FormSubmitResponse } from "@/types/types";
import { ENDPOINTS } from "@/utils/constants";

// Helper to mock global fetch in each test
const mockFetch = (impl: jest.Mock) => {
  (globalThis as any).fetch = impl;
};

describe("formSubmit.service - callSubmitAPI", () => {
  const basePayload: FormSubmitPayload = {
    slug: "test-slug",
    pagename: "Test Page",
    deviceType: "desktop",
    formDataJson: JSON.stringify({ foo: "bar" }),
    apiurl: "/api/test-endpoint",
  };

  afterEach(() => {
    jest.resetAllMocks();
  });

  it("strips /api/ prefix and posts to /api/backend/... with success response", async () => {
    const mockResponse: FormSubmitResponse = {
      success: true,
      message: "ok",
      referenceId: "123",
    };

    const fetchMock = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => mockResponse,
    } as Response);

    mockFetch(fetchMock);

    const result = await callSubmitAPI(basePayload);

    expect(fetchMock).toHaveBeenCalledWith("/api/backend/test-endpoint", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(basePayload),
    });
    expect(result).toEqual(mockResponse);
  });

  it("strips single leading slash when apiurl begins with / but not /api/", async () => {
    const payload = { ...basePayload, apiurl: "/some/other" };

    const fetchMock = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ success: true, message: "ok" }),
    } as Response);

    mockFetch(fetchMock);

    await callSubmitAPI(payload);

    expect(fetchMock).toHaveBeenCalledWith(
      "/api/backend/some/other",
      expect.any(Object),
    );
  });

  it("throws an error when backendPath is empty", async () => {
    const payload = { ...basePayload, apiurl: "" };

    const fetchMock = jest.fn();
    mockFetch(fetchMock);

    await expect(callSubmitAPI(payload)).rejects.toThrow(
      "API endpoint path is required",
    );
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("throws a user-friendly error when response is not ok", async () => {
    const fetchMock = jest.fn().mockResolvedValue({
      ok: false,
      status: 500,
      text: async () => "server error",
    } as Response);

    mockFetch(fetchMock);

    await expect(callSubmitAPI(basePayload)).rejects.toThrow(
      "Unable to submit form. Please try again later.",
    );
  });

  it("wraps non-Error thrown values into a generic Error", async () => {
    const fetchMock = jest
      .fn()
      .mockRejectedValue("string-error" as unknown as Error);

    mockFetch(fetchMock);

    await expect(callSubmitAPI(basePayload)).rejects.toThrow(
      "Unable to submit form. Please try again later.",
    );
  });
});

describe("formSubmit.service - submitExceptionLog", () => {
  const originalEnv = process.env.NODE_ENV;

  const payload = {
    slug: "test-slug",
    pagename: "Test Page",
    deviceType: "desktop",
    formDataJson: JSON.stringify({ error: true }),
    apiurl: "/api/does-not-matter",
  } as unknown as import("@/types/types").ErrorLogPayload;

  afterEach(() => {
    jest.resetAllMocks();
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (process.env as any).NODE_ENV = originalEnv;
  });

  it("posts to /api/backend using ENDPOINTS.submitExceptionLog without /api/ prefix", async () => {
    (
      ENDPOINTS as unknown as { submitExceptionLog: string }
    ).submitExceptionLog = "/api/log-error";

    const mockResponse: FormSubmitResponse = {
      success: true,
      message: "logged",
    };

    const fetchMock = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => mockResponse,
    } as Response);

    mockFetch(fetchMock);

    const result = await submitExceptionLog(payload);

    expect(fetchMock).toHaveBeenCalledWith("/api/backend/log-error", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    expect(result).toEqual(mockResponse);
  });

  it("posts to /api/backend using ENDPOINTS.submitExceptionLog without leading /", async () => {
    (
      ENDPOINTS as unknown as { submitExceptionLog: string }
    ).submitExceptionLog = "/log-error";

    const fetchMock = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ success: true, message: "ok" }),
    } as Response);

    mockFetch(fetchMock);

    await submitExceptionLog(payload);

    expect(fetchMock).toHaveBeenCalledWith(
      "/api/backend/log-error",
      expect.any(Object),
    );
  });

  it("throws a user-friendly error when exception log response is not ok", async () => {
    (
      ENDPOINTS as unknown as { submitExceptionLog: string }
    ).submitExceptionLog = "/api/log-error";

    const fetchMock = jest.fn().mockResolvedValue({
      ok: false,
      status: 500,
      text: async () => "error",
    } as Response);

    mockFetch(fetchMock);

    await expect(submitExceptionLog(payload)).rejects.toThrow(
      "Unable to submit exception log. Please try again later.",
    );
  });

  it("wraps non-Error thrown values into a generic Error for exception log", async () => {
    (
      ENDPOINTS as unknown as { submitExceptionLog: string }
    ).submitExceptionLog = "/api/log-error";

    const fetchMock = jest
      .fn()
      .mockRejectedValue("string-error" as unknown as Error);

    mockFetch(fetchMock);

    await expect(submitExceptionLog(payload)).rejects.toThrow(
      "Unable to submit exception log. Please try again later.",
    );
  });
});
