import {
  ErrorLogPayload,
  FormSubmitPayload,
  FormSubmitResponse,
} from "@/types/types";
import { ENDPOINTS } from "@/utils/constants";

function normalizeError(error: unknown): Error {
  if (error instanceof Error) return error;
  if (typeof error === "string") return new Error(error);
  return new Error("Unknown error");
}

function buildApiErrorLogPayload(
  error: unknown,
  source: string,
  requestPayload?: unknown,
): ErrorLogPayload {
  const now = new Date();
  const err = normalizeError(error);

  return {
    createdDate: now.toISOString(),
    requestPayloadJson: JSON.stringify(requestPayload ?? null),
    message: err.message,
    type: err.name || "APIError",
    stack: err.stack,
    stackTrace: source,
    componentName: source,
    severity: "Error",
    source,
    modifiedById: "",
    createdById: "",
  };
}

export async function logApiError(
  error: unknown,
  source: string,
  requestPayload?: unknown,
): Promise<void> {
  // In test environments, skip remote logging entirely to avoid
  // extra network calls and noisy console output.
  if (process.env.NODE_ENV === "test") {
    return;
  }

  try {
    const payload = buildApiErrorLogPayload(error, source, requestPayload);
    await submitExceptionLog(payload);
  } catch (e) {
    // Swallow any errors to avoid infinite loops
    if (process.env.NODE_ENV !== "production") {
      console.error("Failed to log API error:", e);
    }
  }
}

/**
 * Submits form data to backend
 */
export async function callSubmitAPI(
  payload: FormSubmitPayload,
): Promise<FormSubmitResponse> {
  // Strip leading /api/ from apiurl if present, since we're already proxying through /api/backend
  let backendPath = payload.apiurl;

  if (payload.apiurl.startsWith("/api/")) {
    backendPath = payload.apiurl.slice(5); // Remove "/api/"
  } else if (payload.apiurl.startsWith("/")) {
    backendPath = payload.apiurl.slice(1); // Remove leading "/"
  }

  // If we don't even have a backend path, this is a caller/config error;
  // do not attempt to call fetch or log via API, just throw.
  if (!backendPath) {
    throw new Error("API endpoint path is required");
  }

  try {
    const endpoint = `/api/backend/${backendPath}`;
    const response = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      const errorBody = await response.text();
      void logApiError(new Error(errorBody), "callSubmitAPI", payload);
      throw new Error("Unable to submit form. Please try again later.");
    }

    return (await response.json()) as FormSubmitResponse;
  } catch (err) {
    void logApiError(err, "callSubmitAPI", payload);
    throw err instanceof Error
      ? err
      : new Error("Unable to submit form. Please try again later.");
  }
}

/**
 * Submits UI exception to backend
 */
export async function submitExceptionLog(
  payload: ErrorLogPayload,
): Promise<FormSubmitResponse> {
  try {
    // Strip leading /api/ from endpoint if present
    let backendPath: string = ENDPOINTS.submitExceptionLog;

    if (ENDPOINTS.submitExceptionLog.startsWith("/api/")) {
      backendPath = ENDPOINTS.submitExceptionLog.slice(5); // Remove "/api/"
    } else if (ENDPOINTS.submitExceptionLog.startsWith("/")) {
      backendPath = ENDPOINTS.submitExceptionLog.slice(1); // Remove leading "/"
    }

    const endpoint = `/api/backend/${backendPath}`;
    const response = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      const errorBody = await response.text();
      if (process.env.NODE_ENV !== "production") {
        console.error("Exception Log API Error:", {
          status: response.status,
          body: errorBody,
        });
      }
      throw new Error(
        "Unable to submit exception log. Please try again later.",
      );
    }

    return (await response.json()) as FormSubmitResponse;
  } catch (err) {
    // Avoid calling logApiError here to prevent recursive logging loops

    if (process.env.NODE_ENV !== "production") {
      console.error("Exception log submission failed:", err);
    }
    throw err instanceof Error
      ? err
      : new Error("Unable to submit exception log. Please try again later.");
  }
}
