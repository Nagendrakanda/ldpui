import React from "react";
import { render, screen, waitFor } from "@testing-library/react";
import Banner from "@/layouts/home/Banner";
import { UITexts } from "@/utils/constants";

jest.mock("@contentful/rich-text-react-renderer", () => ({
  documentToReactComponents: (node: any) =>
    node ? <span data-testid="rich-text">{JSON.stringify(node)}</span> : null,
}));

jest.mock("@/utils/commonHelper", () => ({
  getBgImage: (url: string) => `url(${url})`,
  getSafeImageSrc: (url: string) => {
    if (!url) return "";
    if (url.startsWith("//")) {
      return `https:${url}`;
    }
    return url;
  },
  BREAKPOINTS: { sm: 767, md: 768 },
}));

describe("Banner", () => {
  const baseData = {
    title: "Welcome, to Liberty, Dental!",
    description: {
      nodeType: "doc",
      content: [{ value: "Welcome," }],
    },
    subTitle: { nodeType: "doc", content: [{ value: "Banner description" }] },
    actions: [
      {
        fields: {
          title: "Get Started",
          slug: "get-started",
          type: "primary",
          link: [{ fields: { url: "https://example.com" } }],
        },
      },
    ],
    primaryImage: [
      {
        fields: {
          file: { url: "//images.example.com/banner.jpg" },
          description: "Desktop banner image",
        },
      },
    ],
    secondaryImage: [
      {
        fields: {
          file: { url: "//images.example.com/mobile-banner.jpg" },
          description: "Mobile banner image",
        },
      },
    ],
  };

  beforeEach(() => {
    // Reset window.innerWidth for each test
    Object.defineProperty(globalThis, "innerWidth", {
      writable: true,
      configurable: true,
      value: 1024,
    });
  });

  it("renders nothing if no data", () => {
    const { container } = render(<Banner />);
    expect(container.firstChild).toBeNull();
  });

  it("renders the title, description, and button", () => {
    render(<Banner data={baseData as any} />);
    const richTexts = screen.getAllByTestId("rich-text");
    expect(richTexts[0]).toHaveTextContent("Welcome,");
    expect(richTexts[1]).toHaveTextContent("Banner description");
    const linkButton = screen.getByRole("link", { name: "Get Started" });
    expect(linkButton).toBeInTheDocument();
  });

  it("renders the section with correct aria-labelledby and desktop banner image", () => {
    render(<Banner data={baseData as any} />);
    const section = screen.getByRole("region", { hidden: true });
    expect(section).toHaveAttribute("aria-labelledby", UITexts.bannerHeading);
    expect(
      screen.getByRole("img", { name: "Desktop banner image" }),
    ).toHaveAttribute("src", "https://images.example.com/banner.jpg");
  });

  it("uses mobile image and aligns start when window.innerWidth <= sm", async () => {
    Object.defineProperty(globalThis, "innerWidth", {
      writable: true,
      configurable: true,
      value: 500,
    });
    // Force re-render with new width
    render(<Banner data={baseData as any} />);
    const section = screen.getByRole("region", { hidden: true });
    await waitFor(() => {
      expect(section.className).toMatch(/align-items-start/);
    });
    expect(screen.getByRole("img", { name: "Mobile banner image" })).toHaveAttribute(
      "src",
      "https://images.example.com/mobile-banner.jpg",
    );
  });

  it("renders only the first part of the title before the first comma", () => {
    render(
      <Banner
        data={
          {
            ...baseData,
            description: {
              nodeType: "doc",
              content: [{ value: "Line1,Line2,Line3" }],
            },
          } as any
        }
      />,
    );
    const [titleNode] = screen.getAllByTestId("rich-text");
    expect(titleNode).toHaveTextContent("Line1");
  });

  it("does not render button if no action.slug", () => {
    const data = {
      ...baseData,
      actions: [{ fields: { ...baseData.actions[0].fields, slug: undefined } }],
    };
    render(<Banner data={data as any} />);
    expect(screen.queryByRole("link", { name: "Get Started" })).toBeNull();
  });

  it("does not render description if not present", () => {
    const data = { ...baseData, subTitle: undefined, description: undefined };
    render(<Banner data={data as any} />);
    expect(screen.queryByTestId("rich-text")).toBeNull();
  });
});
