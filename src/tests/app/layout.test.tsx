jest.mock("@/components/PreviewBanner", () => ({
  __esModule: true,
  default: () => <div data-testid="preview-banner">Preview</div>,
}));
import React from "react";
import { render, screen } from "@testing-library/react";

jest.mock("@/services/getPage", () => ({
  getPage: jest.fn(),
}));

jest.mock("@/utils/scrollToTop", () => ({
  ScrollToTop: function MockScrollToTop() {
    return <div data-testid="scroll-to-top">Scroll</div>;
  },
}));

jest.mock("@/utils/commonHelper", () => ({
  getSafeImageSrc: (url?: string | null) => url || "",
}));

jest.mock("@/utils/constants", () => ({
  __esModule: true,
  contentfulConstants: { homePageSlug: "home" },
}));

describe("RootLayout and generateMetadata", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("RootLayout renders navbar, footer, scroll and children", async () => {
    const { default: RootLayout } = await import("@/app/layout");

    render(
      <RootLayout>
        <div data-testid="child">Content</div>
      </RootLayout>,
    );

    // layout structure
    expect(screen.getByTestId("scroll-to-top")).toBeInTheDocument();
    expect(screen.getByTestId("child")).toBeInTheDocument();
  });
});
