import { render, fireEvent, screen } from "@testing-library/react";
import ExternalLinkInterceptor from "@/components/ExternalLinkInterceptor";

jest.mock("@/utils/linkUtils", () => ({
  isExternalWebsiteLink: jest.fn(),
  isAllowedExternalHost: jest.fn(() => false),
}));

jest.mock("@/components/ExternalLinkModal", () => ({
  __esModule: true,
  default: ({
    onCancel,
    onContinue,
  }: {
    onCancel: () => void;
    onContinue: () => void;
  }) => (
    <div data-testid="external-link-modal">
      <button type="button" onClick={onCancel}>
        Cancel
      </button>
      <button type="button" onClick={onContinue}>
        Continue
      </button>
    </div>
  ),
}));

const { isExternalWebsiteLink } = jest.requireMock("@/utils/linkUtils");

describe("ExternalLinkInterceptor", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("ignores clicks where target is not an HTMLElement", () => {
    render(<ExternalLinkInterceptor />);

    const event = new MouseEvent("click", { bubbles: true });
    document.dispatchEvent(event);

    expect(isExternalWebsiteLink).not.toHaveBeenCalled();
    expect(screen.queryByTestId("external-link-modal")).toBeNull();
  });

  it("does nothing for links that are not external", () => {
    (isExternalWebsiteLink as jest.Mock).mockReturnValue(false);

    render(
      <>
        <ExternalLinkInterceptor />
        <a href="/internal" data-testid="internal-link">
          Internal
        </a>
      </>,
    );

    const link = screen.getByTestId("internal-link");
    fireEvent.click(link);

    expect(isExternalWebsiteLink).toHaveBeenCalledWith("/internal");
    expect(screen.queryByTestId("external-link-modal")).toBeNull();
  });

  it("opens confirmation modal for external links on normal left-click", () => {
    (isExternalWebsiteLink as jest.Mock).mockReturnValue(true);

    render(
      <>
        <ExternalLinkInterceptor />
        <a href="https://external.com" data-testid="external-link">
          External
        </a>
      </>,
    );

    const link = screen.getByTestId("external-link");
    fireEvent.click(link);

    expect(isExternalWebsiteLink).toHaveBeenCalledWith("https://external.com");
    expect(screen.getByTestId("external-link-modal")).toBeInTheDocument();
  });

  it("does not intercept modified clicks (e.g. ctrl+click)", () => {
    (isExternalWebsiteLink as jest.Mock).mockReturnValue(true);

    render(
      <>
        <ExternalLinkInterceptor />
        <a href="https://external.com" data-testid="modified-click-link">
          External
        </a>
      </>,
    );

    const link = screen.getByTestId("modified-click-link");
    fireEvent.click(link, { ctrlKey: true });

    expect(isExternalWebsiteLink).not.toHaveBeenCalled();
    expect(screen.queryByTestId("external-link-modal")).toBeNull();
  });

  it("closes modal and refocuses the original link on cancel", () => {
    (isExternalWebsiteLink as jest.Mock).mockReturnValue(true);

    render(
      <>
        <ExternalLinkInterceptor />
        <a href="https://external.com" data-testid="cancel-link">
          External
        </a>
      </>,
    );

    const link = screen.getByTestId("cancel-link");
    fireEvent.click(link);

    const modal = screen.getByTestId("external-link-modal");
    expect(modal).toBeInTheDocument();

    const cancelButton = screen.getByText("Cancel");
    fireEvent.click(cancelButton);

    expect(screen.queryByTestId("external-link-modal")).toBeNull();
    expect(link).toHaveFocus();
  });

  it("opens the external link in a new tab and closes modal on continue", () => {
    (isExternalWebsiteLink as jest.Mock).mockReturnValue(true);

    const openSpy = jest
      .spyOn(globalThis, "open")
      .mockImplementation(() => null as any);

    render(
      <>
        <ExternalLinkInterceptor />
        <a href="https://external.com" data-testid="continue-link">
          External
        </a>
      </>,
    );

    const link = screen.getByTestId("continue-link");
    fireEvent.click(link);

    const continueButton = screen.getByText("Continue");
    fireEvent.click(continueButton);

    expect(openSpy).toHaveBeenCalledWith(
      "https://external.com",
      "_blank",
      "noopener,noreferrer",
    );
    expect(screen.queryByTestId("external-link-modal")).toBeNull();

    openSpy.mockRestore();
  });
});
