/* eslint-disable @typescript-eslint/no-explicit-any, @typescript-eslint/prefer-readonly, @typescript-eslint/no-extraneous-class, @typescript-eslint/no-unnecessary-type-assertion, unicorn/prefer-global-this */
import { responseTexts, UITexts } from "@/utils/constants";

// Mock next/server to provide a lightweight NextResponse implementation
jest.mock("next/server", () => {
  class MockNextResponse {
    status: number;
    headers: Headers;
    private _body: any;

    constructor(
      body?: any,
      init?: { status?: number; headers?: Record<string, string> },
    ) {
      this.status = init?.status ?? 200;
      this.headers = new Headers(init?.headers);
      this._body = body;
    }

    async text() {
      return typeof this._body === "string"
        ? this._body
        : (this._body?.toString?.() ?? "");
    }

    async json() {
      return this._body;
    }
  }

  return {
    NextRequest: class {},
    NextResponse: MockNextResponse,
  };
});

jest.mock("@/services/getPdfAssetByFilename", () => ({
  getPdfAssetByFilename: jest.fn(),
}));

jest.mock("@/services/formSubmit.service", () => ({
  logApiError: jest.fn(),
}));

const getPdfAssetByFilenameMock = () =>
  jest.requireMock("@/services/getPdfAssetByFilename") as {
    getPdfAssetByFilename: jest.Mock;
  };

const getFormSubmitMock = () =>
  jest.requireMock("@/services/formSubmit.service") as {
    logApiError: jest.Mock;
  };

async function loadRouteModule() {
  return await import("@/app/resources/documents/[filename]/route");
}

describe("/resources/documents/[filename] route", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.resetModules();
    (global as any).fetch = jest.fn();
  });

  afterEach(() => {
    delete (global as any).fetch;
  });

  it("returns 404 and logs when filename is invalid", async () => {
    const { GET } = await loadRouteModule();
    const { getPdfAssetByFilename } = getPdfAssetByFilenameMock();
    const { logApiError } = getFormSubmitMock();

    const res = await GET(
      {} as any,
      {
        params: Promise.resolve({ filename: "bad/.." }),
      } as any,
    );

    expect(getPdfAssetByFilename).not.toHaveBeenCalled();
    expect(logApiError).toHaveBeenCalledTimes(1);

    expect(res.status).toBe(404);
    const text = await res.text();
    expect(text).toBe(UITexts.fileNotFound);
  });

  it("returns 404 when getPdfAssetByFilename reports file not found", async () => {
    const { getPdfAssetByFilename } = getPdfAssetByFilenameMock();
    getPdfAssetByFilename.mockResolvedValue({
      error: responseTexts.fileNotFound,
    });

    const { GET } = await loadRouteModule();

    const res = await GET(
      {} as any,
      {
        params: Promise.resolve({ filename: "missing.pdf" }),
      } as any,
    );

    expect(getPdfAssetByFilename).toHaveBeenCalledWith("missing.pdf");
    expect((global as any).fetch).not.toHaveBeenCalled();

    expect(res.status).toBe(404);
    const text = await res.text();
    expect(text).toBe(UITexts.fileNotFound);
  });

  it("returns 404 when asset is invalid", async () => {
    const { getPdfAssetByFilename } = getPdfAssetByFilenameMock();
    getPdfAssetByFilename.mockResolvedValue({
      error: responseTexts.assetInvalid,
      assetUrl: "https://cdn.example.com/file.pdf",
    });

    const { GET } = await loadRouteModule();

    const res = await GET(
      {} as any,
      {
        params: Promise.resolve({ filename: "invalid.pdf" }),
      } as any,
    );

    expect((global as any).fetch).not.toHaveBeenCalled();

    expect(res.status).toBe(404);
    const text = await res.text();
    expect(text).toBe(UITexts.assetInvalid);
  });

  it("streams the PDF when the asset fetch succeeds", async () => {
    const { getPdfAssetByFilename } = getPdfAssetByFilenameMock();
    getPdfAssetByFilename.mockResolvedValue({
      error: undefined,
      assetUrl: "https://cdn.example.com/file.pdf",
      contentType: "application/pdf",
    });

    const upstreamResponse = {
      ok: true,
      status: 200,
      statusText: "OK",
      body: "PDFDATA",
    } as any;

    (global as any).fetch = jest.fn().mockResolvedValue(upstreamResponse);

    const { GET } = await loadRouteModule();

    const res = await GET(
      {} as any,
      {
        params: Promise.resolve({ filename: "file.pdf" }),
      } as any,
    );

    expect((global as any).fetch).toHaveBeenCalledWith(
      "https://cdn.example.com/file.pdf",
    );

    expect(res.status).toBe(200);
    const text = await res.text();
    expect(text).toBe("PDFDATA");

    expect(res.headers.get("Content-Type")).toBe("application/pdf");
    expect(res.headers.get("Content-Disposition")).toBe(
      'inline; filename="file.pdf"',
    );
  });

  it("streams non-PDF files with their original content type", async () => {
    const { getPdfAssetByFilename } = getPdfAssetByFilenameMock();
    getPdfAssetByFilename.mockResolvedValue({
      error: undefined,
      assetUrl: "https://cdn.example.com/video.mp4",
      contentType: "video/mp4",
    });

    const upstreamResponse = {
      ok: true,
      status: 200,
      statusText: "OK",
      body: "MP4DATA",
    } as any;

    (global as any).fetch = jest.fn().mockResolvedValue(upstreamResponse);

    const { GET } = await loadRouteModule();

    const res = await GET(
      {} as any,
      {
        params: Promise.resolve({ filename: "video.mp4" }),
      } as any,
    );

    expect((global as any).fetch).toHaveBeenCalledWith(
      "https://cdn.example.com/video.mp4",
    );

    expect(res.status).toBe(200);
    expect(res.headers.get("Content-Type")).toBe("video/mp4");
    expect(res.headers.get("Content-Disposition")).toBe(
      'attachment; filename="video.mp4"',
    );
  });

  it("logs and returns 404 when the asset fetch returns 404", async () => {
    const { getPdfAssetByFilename } = getPdfAssetByFilenameMock();
    const { logApiError } = getFormSubmitMock();

    getPdfAssetByFilename.mockResolvedValue({
      error: undefined,
      assetUrl: "https://cdn.example.com/missing.pdf",
    });

    const upstreamResponse = {
      ok: false,
      status: 404,
      statusText: "Not Found",
    } as any;

    (global as any).fetch = jest.fn().mockResolvedValue(upstreamResponse);

    const { GET } = await loadRouteModule();

    const res = await GET(
      {} as any,
      {
        params: Promise.resolve({ filename: "missing.pdf" }),
      } as any,
    );

    expect((global as any).fetch).toHaveBeenCalledWith(
      "https://cdn.example.com/missing.pdf",
    );

    expect(logApiError).toHaveBeenCalledTimes(1);

    expect(res.status).toBe(404);
    const text = await res.text();
    expect(text).toBe(UITexts.fileNotFound);
  });

  it("logs and returns 500 when the asset fetch fails with a non-404 status", async () => {
    const { getPdfAssetByFilename } = getPdfAssetByFilenameMock();
    const { logApiError } = getFormSubmitMock();

    getPdfAssetByFilename.mockResolvedValue({
      error: undefined,
      assetUrl: "https://cdn.example.com/error.pdf",
    });

    const upstreamResponse = {
      ok: false,
      status: 500,
      statusText: "Server Error",
    } as any;

    (global as any).fetch = jest.fn().mockResolvedValue(upstreamResponse);

    const { GET } = await loadRouteModule();

    const res = await GET(
      {} as any,
      {
        params: Promise.resolve({ filename: "error.pdf" }),
      } as any,
    );

    expect((global as any).fetch).toHaveBeenCalledWith(
      "https://cdn.example.com/error.pdf",
    );

    expect(logApiError).toHaveBeenCalledTimes(1);

    expect(res.status).toBe(500);
    const text = await res.text();
    expect(text).toBe(UITexts.internalServerError);
  });

  it("logs and returns 500 when getPdfAssetByFilename throws", async () => {
    const { getPdfAssetByFilename } = getPdfAssetByFilenameMock();
    const { logApiError } = getFormSubmitMock();

    const error = new Error("Service failure");
    getPdfAssetByFilename.mockRejectedValue(error);

    const { GET } = await loadRouteModule();

    const res = await GET(
      {} as any,
      {
        params: Promise.resolve({ filename: "boom.pdf" }),
      } as any,
    );

    expect((global as any).fetch).not.toHaveBeenCalled();
    expect(logApiError).toHaveBeenCalledTimes(1);

    expect(res.status).toBe(500);
    const text = await res.text();
    expect(text).toBe(UITexts.internalServerError);
  });
});
