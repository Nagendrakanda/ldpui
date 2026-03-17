"use client";

import { useEffect } from "react";
import GenericErrorHandlerComponent from "@/components/common/GenericErrorHandlerComponent";
import { submitExceptionLog } from "@/services/formSubmit.service";
import { ErrorLogPayload } from "@/types/types";

function normalizeError(error: unknown): Error {
  if (error instanceof globalThis.Error) return error;
  if (typeof error === "string") return new globalThis.Error(error);
  return new globalThis.Error("Unknown error");
}

function extractComponentNameFromStack(stack?: string): string | undefined {
  if (!stack) return undefined;

  const lines = stack.split("\n");
  for (const line of lines) {
    const match = /at\s+([^\s(]+)\s*\(/.exec(line);
    const name = match ? match[1].trim() : undefined;

    if (!name) continue;
    if (name.includes("<anonymous>")) continue;
    if (name === "Object.<anonymous>" || name === "HTMLUnknownElement")
      continue;

    return name;
  }

  return undefined;
}

function collectEnvironment() {
  if (globalThis.window === undefined) return {};

  const { location, navigator, screen, devicePixelRatio } = globalThis.window;

  return {
    url: location.href,
    pathname: location.pathname,
    search: location.search,
    userAgent: navigator.userAgent,
    language: navigator.language,
    online: navigator.onLine,
    screenWidth: screen?.width,
    screenHeight: screen?.height,
    pixelRatio: devicePixelRatio,
  };
}

function buildErrorLogPayload(error: unknown, source: string): ErrorLogPayload {
  const now = new Date();
  const err = normalizeError(error);
  const env = collectEnvironment();

  return {
    createdDate: now.toISOString(),
    requestPayloadJson: JSON.stringify({
      url: env.url,
      pathname: env.pathname,
      search: env.search,
      browser: {
        userAgent: env.userAgent,
        language: env.language,
        online: env.online,
      },
      device: {
        screenWidth: env.screenWidth,
        screenHeight: env.screenHeight,
        pixelRatio: env.pixelRatio,
      },
    }),
    message: err.message,
    type: err.name,
    stack: err.stack,
    stackTrace: "Next.js App Router error.tsx",
    componentName: extractComponentNameFromStack(err.stack),
    severity: "Error",
    source,
    modifiedById: "",
    createdById: "",
  };
}

async function logErrorToServer(payload: ErrorLogPayload) {
  try {
    await submitExceptionLog(payload);
  } catch (e) {
    console.error("Error logging failed", e);
  }
}

export default function ErrorBoundary({
  error,
}: Readonly<{
  error: Error & { digest?: string };
  reset: () => void;
}>) {
  useEffect(() => {
    const payload = buildErrorLogPayload(error, "NextAppRouterError");

    void logErrorToServer(payload);
  }, [error]);

  return <GenericErrorHandlerComponent />;
}
