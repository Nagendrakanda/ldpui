import React from "react";
import { render, screen } from "@testing-library/react";
import BrushRibbonLayout from "@/layouts/provider/BrushRibbonLayout";

jest.mock("@contentful/rich-text-react-renderer", () => ({
  documentToReactComponents: (node: any) => (
    <span data-testid="rich-text">
      {typeof node === "string" ? node : "rich"}
    </span>
  ),
}));
jest.mock("next/image", () => (props: any) => (
  <img {...props} alt={props.alt || "img"} />
));

const makeCard = (id = "card1", title = "Card 1") => ({
  sys: { id },
  fields: {
    title,
    content: "Card content",
  },
});

const baseData = {
  title: "Main Title",
  description: "Description",
  primaryImage: [
    { fields: { file: { url: "/img.jpg" }, title: "ImageTitle" } },
  ],
  cards: [makeCard()],
  primaryContent: "Primary Content",
  secondaryContent: "Secondary Content",
};

describe("BrushRibbonLayout", () => {
  it("renders all main content, image, and cards", () => {
    render(<BrushRibbonLayout data={baseData as any} />);
    expect(screen.getByText("Main Title")).toBeInTheDocument();
    expect(screen.getByText("Description")).toBeInTheDocument();
    expect(screen.getByAltText("ImageTitle")).toBeInTheDocument();
    expect(screen.getByText("Card 1")).toBeInTheDocument();
    expect(screen.getByText("Primary Content")).toBeInTheDocument();
    expect(screen.getByText("Secondary Content")).toBeInTheDocument();
  });

  it("renders card first letter in icon circle", () => {
    render(<BrushRibbonLayout data={baseData as any} />);
    expect(screen.getByText("C")).toBeInTheDocument();
  });

  it("renders nothing if no data", () => {
    const { container } = render(<BrushRibbonLayout data={undefined as any} />);
    expect(container.firstChild).toBeNull();
  });

  it("handles missing fields and arrays gracefully", () => {
    const data = { title: "T" };
    render(<BrushRibbonLayout data={data as any} />);
    expect(screen.getByText("T")).toBeInTheDocument();
  });
});
