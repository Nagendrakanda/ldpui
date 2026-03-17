import React from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import BackgroundImageCard from "@/layouts/provider/BackgroundImageCard";

jest.mock("@contentful/rich-text-react-renderer", () => ({
  documentToReactComponents: (node: any) => (
    <span data-testid="rich-text">
      {typeof node === "string" ? node : "rich"}
    </span>
  ),
}));
jest.mock("next/image", () => (props: any) => (
  <img
    {...Object.fromEntries(Object.entries(props).filter(([k]) => k !== "fill"))}
    alt={props.alt || "img"}
  />
));
jest.mock("@/utils/commonHelper", () => ({
  getSafeImageSrc: (url: string) => url,
  getLinkTargetProps: (isInternal: boolean) =>
    isInternal
      ? { target: "_self" }
      : { target: "_blank", rel: "noopener noreferrer" },
}));

const makeCard = (id = "card1", title = "Card 1") => ({
  sys: { id },
  fields: {
    title,
    subTitle: "SubTitle",
    icons: [{ fields: { icon: { fields: { file: { url: "/icon.png" } } } } }],
  },
});

const baseData = {
  title: "Main Title",
  description: "Description",
  primaryImage: [{ fields: { file: { url: "/primary.jpg" } } }],
  secondaryImage: [{ fields: { file: { url: "/secondary.jpg" } } }],
  cards: [makeCard()],
  sections: [
    {
      fields: {
        actions: [
          {
            fields: {
              title: "SectionBtn",
              link: [{ fields: { url: "/section-url", isInternal: false } }],
            },
          },
        ],
        forms: [
          {
            fields: { label: "State", options: ["California-CA", "Nevada-NV"] },
          },
        ],
      },
    },
  ],
  actions: [
    {
      fields: {
        title: "PageBtn",
        link: [{ fields: { url: "/page-url", isInternal: true } }],
      },
    },
  ],
};

describe("BackgroundImageCard", () => {
  it("renders all main content, images, and buttons", () => {
    render(<BackgroundImageCard data={baseData as any} />);
    expect(screen.getByText("Main Title")).toBeInTheDocument();
    expect(screen.getByText("Description")).toBeInTheDocument();
    expect(screen.getAllByAltText("Main Title").length).toBeGreaterThan(0);
    expect(screen.getByText("Card 1")).toBeInTheDocument();
    expect(screen.getByText("PageBtn")).toBeInTheDocument();
    expect(screen.getByText("SectionBtn")).toBeInTheDocument();
    expect(screen.getAllByText("State").length).toBeGreaterThan(0);
  });

  it("renders cards with icons and subtitles", () => {
    render(<BackgroundImageCard data={baseData as any} />);
    expect(screen.getByAltText("Icon")).toBeInTheDocument();
    expect(screen.getByText("SubTitle")).toBeInTheDocument();
  });

  it("handles dropdown open/close and state selection", () => {
    render(<BackgroundImageCard data={baseData as any} />);
    const dropdownBtn = screen.getByRole("button", { name: /state/i });
    fireEvent.click(dropdownBtn);
    expect(screen.getByRole("list")).toBeInTheDocument();
    fireEvent.click(screen.getByText("California"));
    expect(screen.queryByRole("list")).not.toBeInTheDocument();
  });

  it("disables section button if no state selected", () => {
    render(<BackgroundImageCard data={baseData as any} />);
    const btn = screen.getByText("SectionBtn");
    expect(btn.className).toMatch(/disabled/);
  });

  it("enables section button after state selection", () => {
    render(<BackgroundImageCard data={baseData as any} />);
    const dropdownBtn = screen.getByRole("button", { name: /state/i });
    fireEvent.click(dropdownBtn);
    fireEvent.click(screen.getByText("Nevada"));
    const btn = screen.getByText("SectionBtn");
    expect(btn.className).not.toMatch(/disabled/);
  });

  it("renders minimal shell when optional sections are missing", () => {
    render(<BackgroundImageCard data={{ title: "Only title" } as any} />);
    expect(screen.getByText("Only title")).toBeInTheDocument();
  });

  it("handles missing fields and arrays gracefully", () => {
    const data = { title: "T" };
    render(<BackgroundImageCard data={data as any} />);
    expect(screen.getByText("T")).toBeInTheDocument();
  });
});
