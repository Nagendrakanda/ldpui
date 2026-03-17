import { fireEvent, render, screen } from "@testing-library/react";
import ExternalLinkModal from "@/components/ExternalLinkModal";

describe("ExternalLinkModal", () => {
  const originalScrollTo = window.scrollTo;

  beforeEach(() => {
    Object.defineProperty(window, "scrollTo", {
      value: jest.fn(),
      writable: true,
      configurable: true,
    });
  });

  afterEach(() => {
    Object.defineProperty(window, "scrollTo", {
      value: originalScrollTo,
      writable: true,
      configurable: true,
    });
    jest.clearAllMocks();
  });

  it("renders an accessible dialog", () => {
    render(
      <ExternalLinkModal onCancel={jest.fn()} onContinue={jest.fn()} />,
    );

    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(
      screen.getByText("Leaving Liberty Dental Plan"),
    ).toBeInTheDocument();
  });

  it("locks the body at the current scroll position and restores it on unmount", () => {
    Object.defineProperty(window, "scrollY", {
      value: 240,
      writable: true,
      configurable: true,
    });

    const { unmount } = render(
      <ExternalLinkModal onCancel={jest.fn()} onContinue={jest.fn()} />,
    );

    expect(document.body.style.position).toBe("fixed");
    expect(document.body.style.top).toBe("-240px");
    expect(document.body.style.width).toBe("100%");

    unmount();

    expect(window.scrollTo).toHaveBeenCalledWith(0, 240);
  });

  it("calls onCancel when cancel is clicked", () => {
    const onCancel = jest.fn();

    render(<ExternalLinkModal onCancel={onCancel} onContinue={jest.fn()} />);

    fireEvent.click(screen.getByText(/cancel/i));

    expect(onCancel).toHaveBeenCalledTimes(1);
  });

  it("calls onContinue when continue is clicked", () => {
    const onContinue = jest.fn();

    render(<ExternalLinkModal onCancel={jest.fn()} onContinue={onContinue} />);

    fireEvent.click(screen.getByText(/continue/i));

    expect(onContinue).toHaveBeenCalledTimes(1);
  });

  it("calls onCancel when escape is pressed", () => {
    const onCancel = jest.fn();

    render(<ExternalLinkModal onCancel={onCancel} onContinue={jest.fn()} />);

    fireEvent.keyDown(document, { key: "Escape" });

    expect(onCancel).toHaveBeenCalledTimes(1);
  });
});
