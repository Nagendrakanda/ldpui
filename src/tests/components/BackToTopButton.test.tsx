import BackToTopSection from "@/components/common/BackToTopButton";
import { render, screen, fireEvent } from "@testing-library/react";

jest.mock("@/utils/commonHelper", () => ({
  scrollToTop: jest.fn(),
  getSafeImageSrc: (url: string | undefined) => url || "",
}));

describe("BackToTopButton component", () => {
  const { scrollToTop } = jest.requireMock("@/utils/commonHelper");

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("should render the button with default text and aria-label when title is empty", () => {
    render(<BackToTopSection title="" />);
    const button = screen.getByRole("button");
    expect(button).toHaveTextContent("Back to top");
    expect(button).toHaveAttribute("aria-label", "Back to top");
  });

  it("should render icon image when iconUrl is provided and use title as alt", () => {
    render(
      <BackToTopSection title="Go up" iconUrl="https://example.com/icon.png" />,
    );
    const img = screen.getByRole("img");
    expect(img.getAttribute("src")).toContain(
      "url=https%3A%2F%2Fexample.com%2Ficon.png",
    );
    expect(img).toHaveAttribute("alt", "Go up");
  });

  it("should call scrollToTop helper when button is clicked", () => {
    render(<BackToTopSection title="" />);
    const button = screen.getByRole("button");

    fireEvent.click(button);

    expect(scrollToTop).toHaveBeenCalledTimes(1);
  });
});
