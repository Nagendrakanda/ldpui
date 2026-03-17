import React from "react";
import { render, screen } from "@testing-library/react";
import CardsSection from "@/layouts/member/CardsSection";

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

const makeCard = (id = "card1", title = "Card 1", withImage = true) => ({
  sys: { id },
  fields: {
    title,
    image: withImage ? [{ fields: { file: { url: "/img.jpg" } } }] : undefined,
    actions: [{ fields: { url: "/link" } }],
  },
});

const baseData = {
  cards: [makeCard(), makeCard("card2", "Card 2", false)],
};

describe("CardsSection", () => {
  const originalScrollTo = window.scrollTo;

  beforeEach(() => {
    window.scrollTo = jest.fn();
  });

  afterEach(() => {
    window.scrollTo = originalScrollTo;
  });

  it("renders all cards with images and links", () => {
    render(<CardsSection data={baseData as any} />);
    expect(screen.getByText("Card 1")).toBeInTheDocument();
    expect(screen.getByText("Card 2")).toBeInTheDocument();
    expect(screen.getAllByRole("img")).toHaveLength(1); // Only one card has image
    expect(screen.getAllByRole("link")).toHaveLength(2);
  });

  it("scrolls to the top on mount", () => {
    render(<CardsSection data={baseData as any} />);
    expect(window.scrollTo).toHaveBeenCalledWith({
      top: 0,
      left: 0,
      behavior: "auto",
    });
  });

  it("renders nothing if no data", () => {
    const { container } = render(<CardsSection data={undefined as any} />);
    expect(container.firstChild).toBeNull();
  });

  it("handles missing fields and arrays gracefully", () => {
    const data = { cards: [{ sys: { id: "id" }, fields: {} }] };
    render(<CardsSection data={data as any} />);
    expect(screen.getByRole("link")).toBeInTheDocument();
  });
});
