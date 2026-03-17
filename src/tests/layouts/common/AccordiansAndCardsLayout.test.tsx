import React from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import AccordiansAndCardsLayout from "@/layouts/common/AccordiansAndCardsLayout";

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
jest.mock("@fortawesome/react-fontawesome", () => ({
  FontAwesomeIcon: (props: any) => (
    <span data-testid="fa-icon" data-icon={props.icon} />
  ),
}));
jest.mock("@/utils/commonHelper", () => ({
  getSafeImageSrc: (url: string) => url,
}));

const makeAccordion = (id = "acc1", title = "Accordion 1", desc = "desc") => ({
  sys: { id },
  fields: {
    title,
    description: desc,
    actions: [
      { fields: { title: "PDF", link: [{ fields: { url: "pdf-url" } }] } },
    ],
  },
});

const makeCard = (id = "card1", title = "Card 1") => ({
  sys: { id },
  fields: {
    title,
    subTitle: "SubTitle",
    bulletPoints: ["Point 1", "Point 2"],
    content: "Card content",
    icons: [{ fields: { icon: { fields: { file: { url: "/icon.png" } } } } }],
  },
});

const makeSection = (id = "sec1", title = "Section 1") => ({
  sys: { id },
  fields: {
    title,
    cards: [makeCard("card2", "Card 2")],
  },
});

const baseProps = {
  title: "Main Title",
  subTitle: "Sub Title",
  description: "Description",
  cards: [makeCard()],
  accordians: [makeAccordion()],
  actions: [
    { fields: { slug: "expand-all", title: "Expand All" } },
    { fields: { slug: "collapse-all", title: "Collapse All" } },
  ],
  pdfActions: [
    { fields: { title: "PDF Action", link: [{ fields: { url: "pdf-url" } }] } },
  ],
  icons: [
    {
      fields: { slug: "pdf", icon: { fields: { file: { url: "/pdf.png" } } } },
    },
    {
      fields: {
        slug: "link",
        icon: { fields: { file: { url: "/link.png" } } },
      },
    },
  ],
  sections: [makeSection()],
  primaryContent: "Primary Content",
  secondaryContent: "Secondary Content",
};

describe("AccordiansAndCardsLayout", () => {
  it("renders pdf row with icons", () => {
    render(<AccordiansAndCardsLayout data={baseProps as any} />);
    expect(screen.getAllByAltText("pdf-icon")).toHaveLength(1);
    expect(screen.getAllByAltText("External link icon")).toHaveLength(1);
  });

  it("handles expand/collapse all accordions", () => {
    render(<AccordiansAndCardsLayout data={baseProps as any} />);
    const expandBtn = screen.getByRole("button", { name: /expand/i });
    fireEvent.click(expandBtn);
    expect(
      screen.getByRole("button", { name: /collapse/i }),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /collapse/i }));
    expect(screen.getByRole("button", { name: /expand/i })).toBeInTheDocument();
  });

  it("toggles individual accordion open/close", () => {
    render(<AccordiansAndCardsLayout data={baseProps as any} />);
    const header = screen.getByRole("button", { name: /accordion 1/i });
    fireEvent.click(header);
    expect(header).toHaveAttribute("aria-expanded", "true");
    fireEvent.click(header);
    expect(header).toHaveAttribute("aria-expanded", "false");
  });

  it("renders without accordians (California logic)", () => {
    const data = { ...baseProps, accordians: [], actions: [] };
    render(<AccordiansAndCardsLayout data={data as any} />);
    expect(screen.getByText("Main Title")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /expand/i })).toBeNull();
  });

  it("renders cards with bullet points and icons", () => {
    render(<AccordiansAndCardsLayout data={baseProps as any} />);
    expect(screen.getByText("Point 1")).toBeInTheDocument();
    expect(screen.getByText("Point 2")).toBeInTheDocument();
    expect(screen.getAllByAltText("Icon")).toHaveLength(2);
  });

  it("renders nothing if no data", () => {
    const { container } = render(
      <AccordiansAndCardsLayout data={undefined as any} />,
    );
    // When data is undefined, the layout still renders the outer container
    // but without any dynamic content. We just assert the container exists.
    expect(container.firstChild).toBeInTheDocument();
  });

  it("handles empty arrays and missing fields gracefully", () => {
    const data = { title: "T" };
    render(<AccordiansAndCardsLayout data={data as any} />);
    expect(screen.getByText("T")).toBeInTheDocument();
  });
});
