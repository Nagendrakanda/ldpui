import React from "react";
import { render, screen } from "@testing-library/react";
import DynamicCardsWithImage from "@/layouts/common/DynamicCardsWithImageLayout";
jest.mock("next/image", () => (props: any) => (
  <img alt="test-image" {...props} />
));
jest.mock("next/navigation", () => ({
  usePathname: () => "/mock-path",
}));
jest.mock("@contentful/rich-text-react-renderer", () => ({
  documentToReactComponents: (node: any) => (
    <span data-testid="rich-text">
      {typeof node === "string" ? node : "rich"}
    </span>
  ),
}));
jest.mock("@/components/common/CommonButton", () => (props: any) => (
  <button data-testid="common-btn" {...props}>
    {props.title}
  </button>
));

const doc = { nodeType: "document", content: [] } as any;
const makeCard = (overrides = {}) => ({
  fields: {
    title: "Card Title",
    icons: [
      {
        fields: {
          icon: { fields: { file: { url: "/icon.png" } } },
          theme: { fields: { dynamicStyles: { width: "50", height: "50" } } },
        },
      },
    ],
    ...overrides,
  },
});
const makeData = (overrides = {}) => ({
  title: "Main Title",
  description: doc,
  primaryImage: [{ fields: { file: { url: "/img.png" }, title: "img" } }],
  actions: [
    {
      fields: {
        title: "Learn More",
        link: [{ fields: { url: "/learn", isInternal: true } }],
        theme: [
          {
            fields: {
              dynamicStyles: {
                textColor: "foundation-blue",
                backgroundColor: "white",
              },
            },
          },
        ],
        type: "primary",
      },
    },
  ],
  theme: [
    {
      fields: {
        dynamicStyles: {
          backgroundColor: "white",
          headerColor: "foundation-blue",
          contentColor: "white",
          imagePosition: "right",
        },
      },
    },
  ],
  cards: [makeCard()],
  ...overrides,
});

describe("DynamicCardsWithImageLayout", () => {
  it("renders all main sections, image, cards, and button", () => {
    render(<DynamicCardsWithImage data={makeData()} />);
    expect(screen.getByText("Main Title")).toBeInTheDocument();
    expect(screen.getByTestId("rich-text")).toBeInTheDocument();
    expect(screen.getByText("Card Title")).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: /learn more about learn more/i }),
    ).toBeInTheDocument();
    expect(
      screen
        .getAllByRole("img")
        .some((img) => img.getAttribute("src")?.includes("img.png")),
    ).toBe(true);
    // The icon is rendered with alt text equal to the card title
    const iconImg = screen.getByAltText("Card Title");
    expect(iconImg).toBeInTheDocument();
    expect(iconImg.getAttribute("src")).toContain("icon.png");
  });

  it("renders without cards and button", () => {
    render(
      <DynamicCardsWithImage data={makeData({ cards: [], actions: [] })} />,
    );
    expect(screen.getByText("Main Title")).toBeInTheDocument();
    expect(screen.queryByText("Card Title")).not.toBeInTheDocument();
    expect(screen.queryByTestId("common-btn")).not.toBeInTheDocument();
  });

  it("renders with missing optional fields", () => {
    render(<DynamicCardsWithImage data={{ title: "T" }} />);
    expect(screen.getByText("T")).toBeInTheDocument();
  });

  it("renders card without icon", () => {
    const card = makeCard({ icons: [] });
    render(<DynamicCardsWithImage data={makeData({ cards: [card] })} />);
    expect(screen.getByText("Card Title")).toBeInTheDocument();
  });

  it("renders without image if not provided", () => {
    render(<DynamicCardsWithImage data={makeData({ primaryImage: [] })} />);
    expect(
      screen.queryByRole("img", { name: /section image/i }),
    ).not.toBeInTheDocument();
  });

  it("renders null if no data", () => {
    const { container } = render(
      <DynamicCardsWithImage data={undefined as any} />,
    );
    expect(container.firstChild).toBeNull();
  });
});
