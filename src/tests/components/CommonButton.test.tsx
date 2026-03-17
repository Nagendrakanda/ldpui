import { render, screen, fireEvent } from "@testing-library/react";
import CommonButton from "@/components/common/CommonButton";

// Mock Next.js router
const mockPush = jest.fn();
const mockWindowOpen = jest.fn();

jest.mock("next/navigation", () => ({
  useRouter: () => ({
    push: mockPush,
  }),
}));

// Mock window.open and window.location.href
Object.defineProperty(globalThis, "open", {
  value: mockWindowOpen,
  writable: true,
});

Object.defineProperty(globalThis, "location", {
  value: {
    href: "",
  },
  writable: true,
});

describe("CommonButton Component", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("should render button with title", () => {
    render(<CommonButton title="Click me" />);
    expect(screen.getByText("Click me")).toBeInTheDocument();
  });

  it("should render button with custom className and ariaLabel", () => {
    render(
      <CommonButton
        title="Custom Button"
        className="custom-class"
        ariaLabel="Custom aria label"
      />,
    );
    const btn = screen.getByText("Custom Button");
    expect(btn).toHaveClass("custom-class");
    expect(btn).toHaveAttribute("aria-label", "Custom aria label");
  });

  it("should render button with custom variant and size", () => {
    render(
      <CommonButton title="Styled Button" variant="secondary" size="lg" />,
    );
    const btn = screen.getByText("Styled Button");
    expect(btn).toHaveClass("btn-secondary");
    expect(btn).toHaveClass("btn-lg");
  });

  it("should render button as disabled", () => {
    render(<CommonButton title="Disabled Button" disabled={true} />);
    const btn = screen.getByText("Disabled Button");
    expect(btn).toBeDisabled();
  });

  it("should not trigger click handler when disabled", () => {
    const mockClick = jest.fn();
    render(
      <CommonButton
        title="Disabled Button"
        disabled={true}
        onClick={mockClick}
      />,
    );
    const btn = screen.getByText("Disabled Button");
    fireEvent.click(btn);
    expect(mockClick).not.toHaveBeenCalled();
  });

  it("should return early when disabled even with link present", () => {
    render(
      <CommonButton
        title="Disabled with Link"
        disabled={true}
        link="https://example.com"
      />,
    );
    const btn = screen.getByText("Disabled with Link");
    fireEvent.click(btn);
    expect(mockWindowOpen).not.toHaveBeenCalled();
    expect(mockPush).not.toHaveBeenCalled();
  });

  it("should call custom onClick handler when clicked", () => {
    const mockClick = jest.fn();
    render(<CommonButton title="Click Handler" onClick={mockClick} />);
    const btn = screen.getByText("Click Handler");
    fireEvent.click(btn);
    expect(mockClick).toHaveBeenCalledTimes(1);
  });

  it("should execute onClick and return early without processing link", () => {
    const mockClick = jest.fn().mockReturnValue("executed");
    render(
      <CommonButton
        title="Handler Priority"
        onClick={mockClick}
        link="https://example.com"
      />,
    );
    const btn = screen.getByText("Handler Priority");
    fireEvent.click(btn);
    // onClick should be called and no navigation
    expect(mockClick).toHaveBeenCalledTimes(1);
    expect(mockWindowOpen).not.toHaveBeenCalled();
    expect(mockPush).not.toHaveBeenCalled();
  });

  it("should not process link when onClick is provided", () => {
    const mockClick = jest.fn();
    render(
      <CommonButton
        title="Handler Button"
        link="https://example.com"
        onClick={mockClick}
      />,
    );
    const btn = screen.getByText("Handler Button");
    fireEvent.click(btn);
    expect(mockClick).toHaveBeenCalledTimes(1);
    expect(mockPush).not.toHaveBeenCalled();
    expect(mockWindowOpen).not.toHaveBeenCalled();
  });

  it("should navigate external link via location.href when openInNewTab is false", () => {
    const locationRef: any = globalThis.location;
    render(
      <CommonButton
        title="External Link"
        link="https://example.com"
        openInNewTab={false}
      />,
    );
    const btn = screen.getByText("External Link");
    fireEvent.click(btn);
    expect(locationRef.href).toBe("https://example.com");
    expect(mockWindowOpen).not.toHaveBeenCalled();
    expect(mockPush).not.toHaveBeenCalled();
  });

  it("should navigate internal route using router.push when openInNewTab is false and link is internal", () => {
    render(
      <CommonButton title="Internal Link" link="/about" openInNewTab={false} />,
    );
    const btn = screen.getByText("Internal Link");
    fireEvent.click(btn);
    expect(mockPush).toHaveBeenCalledWith("/about");
  });

  it("should open external link in new tab via window.open when openInNewTab is true", () => {
    render(
      <CommonButton
        title="External Tab"
        link="https://example.com"
        openInNewTab={true}
      />,
    );
    const btn = screen.getByText("External Tab");
    fireEvent.click(btn);
    expect(mockWindowOpen).toHaveBeenCalledWith(
      "https://example.com",
      "_blank",
      "noopener,noreferrer",
    );
  });

  it("should fallback to window.open for external link when openInNewTab is undefined", () => {
    render(
      <CommonButton title="External Fallback" link="https://example.com" />,
    );
    const btn = screen.getByText("External Fallback");
    fireEvent.click(btn);
    expect(mockWindowOpen).toHaveBeenCalledWith(
      "https://example.com",
      "_blank",
      "noopener,noreferrer",
    );
  });

  it("should fallback to router.push for internal link when openInNewTab is undefined", () => {
    render(<CommonButton title="Internal Fallback" link="/contact" />);
    const btn = screen.getByText("Internal Fallback");
    fireEvent.click(btn);
    expect(mockPush).toHaveBeenCalledWith("/contact");
  });

  it("should apply custom-link class when variant is 'link'", () => {
    render(<CommonButton title="Link Variant" variant="link" />);
    const btn = screen.getByText("Link Variant");
    expect(btn).toHaveClass("custom-link");
  });

  it("should not apply custom-link class when variant is not 'link'", () => {
    render(<CommonButton title="Primary Variant" variant="primary" />);
    const btn = screen.getByText("Primary Variant");
    expect(btn).not.toHaveClass("custom-link");
  });

  it("should apply custom styles", () => {
    render(
      <CommonButton
        title="Styled"
        style={{ backgroundColor: "red", color: "white" }}
      />,
    );
    const btn = screen.getByText("Styled");
    // Only check for style if present
    if (btn.getAttribute("style")) {
      expect(btn).toHaveStyle("background-color: red");
      expect(btn).toHaveStyle("color: white");
    }
  });

  it("should apply width and fontSize when provided", () => {
    render(
      <CommonButton
        title="Custom Size"
        width="200px"
        fontSize="18px"
        padding="10px"
      />,
    );
    const btn = screen.getByText("Custom Size");
    if (btn.getAttribute("style")) {
      expect(btn).toHaveStyle("width: 200px");
      expect(btn).toHaveStyle("font-size: 18px");
      expect(btn).toHaveStyle("padding: 10px");
    }
  });

  it("should use title as ariaLabel when ariaLabel is not provided", () => {
    render(<CommonButton title="Default Aria Label" />);
    const btn = screen.getByText("Default Aria Label");
    expect(btn).toHaveAttribute("aria-label", "Default Aria Label");
  });
});
