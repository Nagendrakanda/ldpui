export const dynamic = "force-dynamic";
import { NextRequest, NextResponse } from "next/server";
import { getAzureToken } from "@/lib/azure-auth";
import { API_ERROR_TEXTS, PROXY_CONFIG } from "@/utils/constants";
import { logApiError } from "@/services/formSubmit.service";

const BACKEND_URL = process.env.API_BASE_URL;
/** When set, sent as Ocp-Apim-Subscription-Key (required when backend is reached via APIM). */
const APIM_SUBSCRIPTION_KEY = process.env.API_SUBSCRIPTION_KEY;

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ path: string[] }> },
) {
  const { path } = await params;
  return handleRequest(request, path, "GET");
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ path: string[] }> },
) {
  const { path } = await params;
  return handleRequest(request, path, "POST");
}

async function handleRequest(
  request: NextRequest,
  pathSegments: string[],
  method: "GET" | "POST",
) {
  try {
    if (!BACKEND_URL) {
      return NextResponse.json(
        { error: API_ERROR_TEXTS.backendNotConfigured },
        { status: 500 },
      );
    }

    if (!pathSegments || pathSegments.length === 0) {
      return NextResponse.json(
        { error: API_ERROR_TEXTS.apiPathRequired },
        { status: 400 },
      );
    }

    // Validate path segments to prevent path traversal attacks
    const invalidSegments = pathSegments.some(
      (segment) =>
        segment.includes("..") ||
        segment.includes("/") ||
        segment.includes("\\"),
    );
    if (invalidSegments) {
      return NextResponse.json(
        { error: API_ERROR_TEXTS.invalidPathSegments },
        { status: 400 },
      );
    }

    const backendPath = `/api/${pathSegments.join("/")}`;
    const baseUrl = BACKEND_URL.endsWith("/")
      ? BACKEND_URL.slice(0, -1)
      : BACKEND_URL;
    const fullUrl = `${baseUrl}${backendPath}`;

    const token = await getAzureToken();

    const headers: Record<string, string> = {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    };
    if (APIM_SUBSCRIPTION_KEY) {
      headers["Ocp-Apim-Subscription-Key"] = APIM_SUBSCRIPTION_KEY;
    }
    const options: RequestInit = {
      method,
      headers,
      cache: "no-store",
    };

    if (method === "POST") {
      const bodyText = await request.text();
      // Limit request body size to prevent abuse
      if (bodyText.length > PROXY_CONFIG.requestBodyLimitBytes) {
        return NextResponse.json(
          { error: API_ERROR_TEXTS.requestBodyTooLarge },
          { status: 413 },
        );
      }
      options.body = bodyText;
    }

    // Add timeout to prevent hanging requests
    const controller = new AbortController();
    const timeoutId = setTimeout(
      () => controller.abort(),
      PROXY_CONFIG.backendTimeoutMs,
    );

    let upstreamResponse: Response;
    try {
      upstreamResponse = await fetch(fullUrl, {
        ...options,
        signal: controller.signal,
      });
      clearTimeout(timeoutId);
    } catch (error) {
      clearTimeout(timeoutId);

      void logApiError(error, "handleRequest", {
        url: fullUrl,
        method,
        pathSegments,
      });
      throw error;
    }
    const contentType = upstreamResponse.headers.get("content-type") || "";
    const text = await upstreamResponse.text();

    if (
      contentType.includes("text/html") ||
      text.trim().startsWith("<!DOCTYPE") ||
      text.trim().startsWith("<html")
    ) {
      return NextResponse.json(
        {
          error: "Backend returned an error page",
          status: upstreamResponse.status,
          message:
            "The backend API returned an HTML error page instead of JSON.",
        },
        { status: upstreamResponse.status || 500 },
      );
    }

    let data: unknown;
    try {
      data = text ? JSON.parse(text) : null;
    } catch (parseError) {
      void logApiError(parseError, "handleRequest", {
        url: fullUrl,
        status: upstreamResponse.status,
        contentType,
        preview: text.substring(0, 200),
      });
      return NextResponse.json(
        {
          error: "Invalid JSON response from backend",
          status: upstreamResponse.status,
          message: "Backend returned non-JSON response",
        },
        { status: upstreamResponse.status || 500 },
      );
    }

    return NextResponse.json(data, { status: upstreamResponse.status });
  } catch (error) {
    void logApiError(error, "handleRequest");
    return NextResponse.json({ error: "Request failed" }, { status: 500 });
  }
}
