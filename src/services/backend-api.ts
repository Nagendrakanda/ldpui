"server-only";
// SERVER-SIDE helper for calling the backend API with Azure AD token

import { getAzureToken } from "@/lib/azure-auth";
import { CONTENTFUL_ENDPOINTS, PROXY_CONFIG } from "@/utils/constants";
import { logApiError } from "./formSubmit.service";

const BACKEND_URL = process.env.API_BASE_URL;
/** When set, sent as Ocp-Apim-Subscription-Key (required when backend is reached via APIM). */
const APIM_SUBSCRIPTION_KEY = process.env.API_SUBSCRIPTION_KEY;

async function apiRequest<T>(
  endpoint: string,
  options: { method?: string; body?: unknown } = {},
): Promise<T> {
  if (!BACKEND_URL) {
    throw new Error("API_BASE_URL not configured");
  }

  const token = await getAzureToken();
  const { method = "GET", body } = options;

  // Add timeout to prevent hanging requests
  const controller = new AbortController();
  const timeoutId = setTimeout(
    () => controller.abort(),
    PROXY_CONFIG.backendTimeoutMs,
  );

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    Authorization: `Bearer ${token}`,
  };
  if (APIM_SUBSCRIPTION_KEY) {
    headers["Ocp-Apim-Subscription-Key"] = APIM_SUBSCRIPTION_KEY;
  }

  try {
    const response = await fetch(`${BACKEND_URL}${endpoint}`, {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined,
      cache: "no-store",
      signal: controller.signal,
    });
    clearTimeout(timeoutId);

    if (!response.ok) {
      throw new Error(`Backend API request failed: ${response.status}`);
    }

    return response.json();
  } catch (error) {
    clearTimeout(timeoutId);
    if (error instanceof Error && error.name === "AbortError") {
      throw new Error("Backend API request timed out");
    }
    void logApiError(error, "apiRequest", { error, endpoint, method });
    throw error;
  }
}

export const backendApi = {
  getMasterPages: () => apiRequest(CONTENTFUL_ENDPOINTS.getMasterPages),
  getMasterPersonas: () => apiRequest(CONTENTFUL_ENDPOINTS.getMasterPersona),
};
