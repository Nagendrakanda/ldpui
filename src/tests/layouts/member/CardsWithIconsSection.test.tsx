/* eslint-disable @typescript-eslint/no-explicit-any */
import React from "react";
import { render, screen } from "@testing-library/react";
import CardsWithIconsSection from "@/layouts/member/CardsWithIconsSection";

jest.mock("next/image", () => (props: any) => (
  <img {...props} alt={props.alt || "img"} />
));
jest.mock("next/link", () => ({
  __esModule: true,
  default: ({ href, children, ...rest }: any) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));
jest.mock("@contentful/rich-text-react-renderer", () => ({
  documentToReactComponents: (node: any) => (
    <span data-testid="rich-text">
      {typeof node === "string" ? node : "rich"}
    </span>
  ),
}));

const makeCard = (id = "card1", title = "Card 1", withIcon = true) => ({
  sys: { id },
  fields: {
    title,
    subTitle: "SubTitle",
    icons: withIcon
      ? [{ fields: { icon: { fields: { file: { url: "/icon.png" } } } } }]
      : undefined,
    actions: [{ fields: { url: "/link" } }],
  },
});

const baseData = {
  cards: [makeCard(), makeCard("card2", "Card 2", false)],
};

describe("CardsWithIconsSection", () => {
  it("renders all cards with icons, titles, and links", () => {
    render(<CardsWithIconsSection data={baseData as any} />);
    expect(screen.getByText("Card 1")).toBeInTheDocument();
    expect(screen.getByText("Card 2")).toBeInTheDocument();
    expect(screen.getAllByRole("img")).toHaveLength(1); // Only one card has icon
    expect(screen.getAllByRole("link")).toHaveLength(2);
  });

  it("renders subtitle using rich text", () => {
    render(<CardsWithIconsSection data={baseData as any} />);
    expect(screen.getAllByTestId("rich-text")).toHaveLength(2);
  });

  it("renders message if no cards", () => {
    render(
      <CardsWithIconsSection
        data={{ title: "Title", subTitle: "SubTitle", cards: [] } as any}
      />,
    );
    expect(screen.getByText(/no categories available/i)).toBeInTheDocument();
  });

  it("renders nothing if no data", () => {
    const { container } = render(
      <CardsWithIconsSection data={undefined as any} />,
    );
    expect(container.firstChild).toBeNull();
  });

  it("handles missing fields and arrays gracefully", () => {
    const data = { cards: [{ sys: { id: "id" }, fields: {} }] };
    render(<CardsWithIconsSection data={data as any} />);
    expect(screen.getByRole("link")).toBeInTheDocument();
  });
});
