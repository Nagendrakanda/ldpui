"server-only";
// Note: Module-level cache is safe for Next.js API routes (Node.js runtime, not Edge)

import { logApiError } from "@/services/formSubmit.service";
import { AUTH_CONFIG } from "@/utils/constants";

let cachedToken: string | null = null;
let tokenExpiry = 0;

export async function getAzureToken(): Promise<string> {
  // Return cached token if still valid (with safety buffer before expiry)
  if (cachedToken && Date.now() < tokenExpiry - AUTH_CONFIG.expiryBufferMs) {
    return cachedToken;
  }

  const tenantId = process.env.API_TENANT_ID;
  const clientId = process.env.API_CLIENT_ID;
  const clientSecret = process.env.API_CLIENT_SECRET;
  const audience = process.env.API_AUDIENCE;

  if (!tenantId || !clientId || !clientSecret || !audience) {
    throw new Error("Azure AD environment variables not configured");
  }

  const tokenUrl = `${AUTH_CONFIG.azureLoginBaseUrl}/${tenantId}${AUTH_CONFIG.azureTokenPath}`;

  // Add timeout to prevent hanging requests
  const controller = new AbortController();
  const timeoutId = setTimeout(
    () => controller.abort(),
    AUTH_CONFIG.tokenTimeoutMs,
  );

  try {
    const response = await fetch(tokenUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: new URLSearchParams({
        grant_type: "client_credentials",
        client_id: clientId,
        client_secret: clientSecret,
        scope: `api://${audience}/.default`,
      }),
      cache: "no-store",
      signal: controller.signal,
    });
    clearTimeout(timeoutId);

    if (!response.ok) {
      const error = await response.text();
      void logApiError(new Error(error), "Azure AD token acquisition failed", {
        status: response.status,
        statusText: response.statusText,
        error: error.substring(0, 500),
      });
      throw new Error("Failed to acquire Azure AD token");
    }

    const data: { access_token: string; expires_in: number } =
      await response.json();

    cachedToken = data.access_token;
    tokenExpiry = Date.now() + data.expires_in * 1000;

    return cachedToken;
  } catch (error) {
    clearTimeout(timeoutId);
    void logApiError(error, "getAzureToken", { error });
    throw error;
  }
}
