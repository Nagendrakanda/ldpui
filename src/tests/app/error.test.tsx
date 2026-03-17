import React from "react";
import { render, waitFor } from "@testing-library/react";

// Mock the error logging service so we can capture payloads
jest.mock("@/services/formSubmit.service", () => ({
  submitExceptionLog: jest.fn().mockResolvedValue({ success: true }),
}));

// Mock the generic error UI so we can assert it's rendered
jest.mock("@/components/common/GenericErrorHandlerComponent", () => ({
  __esModule: true,
  default: () => <div data-testid="generic-error">Generic Error</div>,
}));

describe("App error boundary (error.tsx)", () => {
  const { submitExceptionLog } = jest.requireMock(
    "@/services/formSubmit.service",
  );

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("renders GenericErrorHandlerComponent and logs a normal Error", async () => {
    const error = new Error("Boom");
    error.name = "CustomError";
    error.stack =
      "Error: Boom\n" +
      "    at MyComponent (MyComponent.tsx:10:5)\n" +
      "    at Object.<anonymous> (index.tsx:1:1)";

    const { default: ErrorBoundary } = await import("@/app/error");

    render(<ErrorBoundary error={error as any} reset={jest.fn()} />);

    // UI is rendered
    await waitFor(() => {
      expect(
        document.querySelector("[data-testid='generic-error']"),
      ).toBeTruthy();
    });

    // Logging is called with a payload derived from the error
    await waitFor(() => {
      expect(submitExceptionLog).toHaveBeenCalledTimes(1);
    });

    const payload = (submitExceptionLog as jest.Mock).mock.calls[0][0];
    expect(payload.message).toBe("Boom");
    expect(payload.type).toBe("CustomError");
    expect(payload.severity).toBe("Error");
    expect(payload.source).toBe("NextAppRouterError");
    expect(typeof payload.createdDate).toBe("string");
    expect(payload.componentName).toBe("MyComponent");

    const parsedEnv = JSON.parse(payload.requestPayloadJson);
    expect(parsedEnv.browser.userAgent).toBeDefined();
    expect(parsedEnv.device.screenWidth).toBeDefined();
  });

  it("normalizes string error values", async () => {
    const stringError = "string-failure";

    const { default: ErrorBoundary } = await import("@/app/error");

    render(<ErrorBoundary error={stringError as any} reset={jest.fn()} />);

    await waitFor(() => {
      expect(submitExceptionLog).toHaveBeenCalledTimes(1);
    });

    const payload = (submitExceptionLog as jest.Mock).mock.calls[0][0];
    expect(payload.message).toBe("string-failure");
    expect(payload.type).toBe("Error");
  });

  it("normalizes unknown error shapes to a generic Error", async () => {
    const weirdError = { foo: "bar" };

    const { default: ErrorBoundary } = await import("@/app/error");

    render(<ErrorBoundary error={weirdError as any} reset={jest.fn()} />);

    await waitFor(() => {
      expect(submitExceptionLog).toHaveBeenCalledTimes(1);
    });

    const payload = (submitExceptionLog as jest.Mock).mock.calls[0][0];
    expect(payload.message).toBe("Unknown error");
    expect(payload.type).toBe("Error");
  });

  it("swallows failures from submitExceptionLog and still renders UI", async () => {
    (submitExceptionLog as jest.Mock).mockRejectedValueOnce(
      new Error("network down"),
    );

    const error = new Error("Kaboom");
    const { default: ErrorBoundary } = await import("@/app/error");

    render(<ErrorBoundary error={error as any} reset={jest.fn()} />);

    await waitFor(() => {
      expect(
        document.querySelector("[data-testid='generic-error']"),
      ).toBeTruthy();
    });

    await waitFor(() => {
      expect(submitExceptionLog).toHaveBeenCalledTimes(1);
    });
  });
});
