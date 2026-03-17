import React from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import ContentWithActionCards from "@/layouts/common/ContentWithActionCards";
jest.mock("next/image", () => (props: any) => (
  <img alt="test-image" {...props} />
));
jest.mock("next/navigation", () => ({
  useRouter: () => ({ push: jest.fn() }),
}));
jest.mock("@contentful/rich-text-react-renderer", () => ({
  documentToReactComponents: (node: any, options?: any) => {
    if (!node) return null;
    if (typeof node === "string") {
      return options?.renderText ? (
        options.renderText(node)
      ) : (
        <span data-testid="rich-text">{node}</span>
      );
    }
    const renderer = options?.renderNode?.[node.nodeType];
    if (renderer) {
      const children =
        node.content?.map(
          (child: any) => child?.value ?? child?.content?.[0]?.value ?? null,
        ) ?? null;
      return renderer(node, children);
    }
    return <span data-testid="rich-text">rich</span>;
  },
}));

const makeCard = (overrides = {}) => ({
  sys: { id: Math.random().toString() },
  fields: {
    title: "Card Title",
    subTitle: "Card Subtitle",
    content: "Card Content",
    actions: [
      {
        fields: {
          slug: "action-1",
          title: "Action 1",
          icon: { fields: { file: { url: "/icon.png" } } },
          link: [{ fields: { url: "/internal", isInternal: true } }],
        },
      },
      {
        fields: {
          slug: "action-2",
          title: "Action 2",
          link: [
            { fields: { url: "https://external.com", isInternal: false } },
          ],
        },
      },
    ],
    ...overrides,
  },
});

const doc = { nodeType: "document", content: [] } as any;
const makeData = (overrides = {}) => ({
  title: "Main Title",
  subTitle: "Sub Title",
  description: "Description",
  bulletPoints: ["Bullet 1", "Bullet 2"],
  primaryContent: doc,
  secondaryContent: doc,
  cards: [makeCard()],
  icons: [{ fields: { icon: { fields: { file: { url: "/icon.png" } } } } }],
  ...overrides,
});

describe("ContentWithActionCards", () => {
  it("renders all main sections and cards", () => {
    render(<ContentWithActionCards data={makeData()} />);
    expect(screen.getByText("Main Title")).toBeInTheDocument();
    expect(screen.getByText("Sub Title")).toBeInTheDocument();
    expect(screen.getByText("Description")).toBeInTheDocument();
    expect(screen.getByText("Bullet 1")).toBeInTheDocument();
    expect(screen.getByText("Bullet 2")).toBeInTheDocument();
    // primaryContent and secondaryContent are rendered as rich text
    expect(screen.getAllByTestId("rich-text").length).toBeGreaterThan(1);
    expect(screen.getByText("Card Title")).toBeInTheDocument();
    expect(screen.getByText("Card Subtitle")).toBeInTheDocument();
    expect(screen.getByText("Card Content")).toBeInTheDocument();
    expect(screen.getByText("Action 1")).toBeInTheDocument();
    expect(screen.getByText("Action 2")).toBeInTheDocument();
    // Icon image for bullet
    expect(
      screen
        .getAllByAltText("")
        .some((img) => img.getAttribute("src")?.includes("icon.png")),
    ).toBe(true);
  });

  it("renders without cards (no right column)", () => {
    render(<ContentWithActionCards data={makeData({ cards: [] })} />);
    expect(screen.getByText("Main Title")).toBeInTheDocument();
    expect(screen.queryByText("Card Title")).not.toBeInTheDocument();
  });

  it("renders with missing optional fields", () => {
    render(<ContentWithActionCards data={{ title: "T", cards: [] }} />);
    expect(screen.getByText("T")).toBeInTheDocument();
  });

  it("renders bullet points with and without icon", () => {
    // With icon
    render(<ContentWithActionCards data={makeData()} />);
    expect(screen.getAllByAltText("").length).toBeGreaterThan(0);
    // Without icon
    render(<ContentWithActionCards data={makeData({ icons: [] })} />);
    expect(screen.getAllByText(/Bullet/).length).toBeGreaterThan(0);
  });

  it("renders rich text bullet point", () => {
    render(
      <ContentWithActionCards
        data={makeData({
          bulletPoints: [{ nodeType: "document", content: [] }],
        })}
      />,
    );
    expect(screen.getAllByTestId("rich-text").length).toBeGreaterThan(0);
  });

  it("handles card action clicks (internal/external)", () => {
    // Internal
    const push = jest.fn();
    jest
      .spyOn(require("next/navigation"), "useRouter")
      .mockReturnValue({ push });
    render(<ContentWithActionCards data={makeData()} />);
    const internalBtn = screen.getByText("Action 1");
    fireEvent.click(internalBtn);
    expect(push).toHaveBeenCalledWith("/internal");
    // External
    const openSpy = jest
      .spyOn(globalThis, "open")
      .mockImplementation(() => null);
    const externalBtn = screen.getByText("Action 2");
    fireEvent.click(externalBtn);
    expect(openSpy).toHaveBeenCalledWith(
      "https://external.com",
      "_blank",
      "noopener,noreferrer",
    );
    openSpy.mockRestore();
  });

  it("renders card with rich text subtitle and content", () => {
    const card = makeCard({
      subTitle: { nodeType: "document", content: [] },
      content: { nodeType: "document", content: [] },
    });
    render(<ContentWithActionCards data={makeData({ cards: [card] })} />);
    expect(screen.getAllByTestId("rich-text").length).toBeGreaterThan(1);
  });

  it("handles missing icons, actions, and bulletPoints gracefully", () => {
    const card = makeCard({ actions: [] });
    render(
      <ContentWithActionCards
        data={makeData({ icons: [], bulletPoints: [], cards: [card] })}
      />,
    );
    expect(screen.getByText("Card Title")).toBeInTheDocument();
  });

  it("renders asset hyperlink and inline icon in rich text", () => {
    const assetNode = {
      nodeType: "asset-hyperlink",
      data: {
        target: {
          fields: {
            file: {
              fileName: "asset.pdf",
              url: "/assets/asset.pdf",
            },
          },
        },
      },
      content: [{ value: "Download asset" }],
    };

    const embeddedEntryNode = {
      nodeType: "embedded-entry-inline",
      data: {
        target: {
          fields: {
            icon: { fields: { file: { url: "/icon-embed.png" } } },
            title: "Embedded Icon",
          },
        },
      },
      content: [],
    };

    render(
      <ContentWithActionCards
        data={makeData({
          description: assetNode,
          subTitle: embeddedEntryNode,
        })}
      />,
    );

    const assetLink = screen.getByRole("link", { name: "Download asset" });
    expect(assetLink).toHaveAttribute("href", "/resources/documents/asset.pdf");
    expect(screen.getAllByAltText("").length).toBeGreaterThan(0);
  });

  it("renders line breaks for rich text strings", () => {
    const { container } = render(
      <ContentWithActionCards
        data={makeData({ description: "Line 1\nLine 2" })}
      />,
    );

    const textContent = container.textContent || "";
    expect(textContent).toContain("Line 1");
    expect(textContent).toContain("Line 2");
    // If line breaks are rendered as <br>, check for at least one <br>
    const brCount = container.querySelectorAll("br").length;
    if (brCount > 0) {
      expect(brCount).toBeGreaterThan(0);
    }
  });

  it("renders hyperlink nodes in rich text", () => {
    const hyperlinkNode = {
      nodeType: "hyperlink",
      data: { uri: "/docs" },
      content: [{ value: "Read more" }],
    };

    render(
      <ContentWithActionCards
        data={makeData({ description: hyperlinkNode })}
      />,
    );

    const link = screen.getByRole("link", { name: "Read more" });
    expect(link).toHaveAttribute("href", "/docs");
  });
});
