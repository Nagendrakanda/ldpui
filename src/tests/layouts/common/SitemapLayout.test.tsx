import React from "react";
import { render, screen } from "@testing-library/react";
import SitemapLayout from "@/layouts/common/SitemapLayout";
import { UITexts } from "@/utils/constants";

jest.mock("next/link", () => {
  return ({ href, children, className }: any) => (
    <a href={href} className={className}>
      {children}
    </a>
  );
});

const makeLinkItem = (fields: any) => ({ fields });

const makeCard = (fields: any) => ({ fields });

describe("SitemapLayout", () => {
  it("renders cards across three columns with title links and nested internal/external links", () => {
    const cards: any[] = [
      // Column 1, card 1: has title link and one internal child link
      makeCard({
        slug: "card-1",
        title: "Card One",
        actions: [
          makeLinkItem({
            slug: "title-link-1",
            title: "Title Link 1",
            url: "/card-one",
            isInternal: true,
          }),
          makeLinkItem({
            slug: "internal-child-1",
            title: "Internal Child 1",
            url: "/internal-1",
            isInternal: true,
          }),
        ],
      }),
      // Column 1, card 2: plain heading title, nested external child link
      makeCard({
        slug: "card-2",
        title: "Card Two",
        actions: [
          makeLinkItem({
            slug: "section-heading-2",
            title: "Section Heading 2",
            link: [
              makeLinkItem({
                slug: "external-child-2",
                title: "External Child 2",
                url: "https://example.com/child-2",
                isInternal: false,
              }),
            ],
          }),
        ],
      }),
      // Column 2, card 3
      makeCard({
        slug: "card-3",
        title: "Card Three",
        actions: [],
      }),
      // Column 2, card 4
      makeCard({
        slug: "card-4",
        title: "Card Four",
        actions: [],
      }),
      // Column 3, card 5
      makeCard({
        slug: "card-5",
        title: "Card Five",
        actions: [],
      }),
    ];

    const data: any = { cards };

    const { container } = render(<SitemapLayout data={data} />);

    // Three column containers
    const columns = container.querySelectorAll(".col-12.col-md-6.col-lg-4");
    expect(columns.length).toBe(3);

    // Title for card with first action url rendered as link via Next Link
    const titleLink = screen.getByRole("link", { name: "Card One" });
    expect(titleLink).toHaveAttribute("href", "/card-one");

    // Section heading without url rendered as text (not link)
    expect(screen.getByText("Section Heading 2")).toBeInTheDocument();
    expect(
      screen.queryByRole("link", { name: "Section Heading 2" }),
    ).toBeNull();

    // Internal child link rendered via Link mock (no target/rel)
    const internalChild = screen.getByRole("link", {
      name: "Internal Child 1",
    });
    expect(internalChild).toHaveAttribute("href", "/internal-1");
    expect(internalChild).not.toHaveAttribute("target");
    expect(internalChild).not.toHaveAttribute("rel");

    // External child rendered as anchor with target _blank and rel noopener noreferrer
    const externalChild = screen.getByRole("link", {
      name: "External Child 2",
    });
    expect(externalChild).toHaveAttribute(
      "href",
      "https://example.com/child-2",
    );
    expect(externalChild).toHaveAttribute("target", "_blank");
    expect(externalChild).toHaveAttribute("rel", UITexts.noopenerNoreferrer);

    // Card titles without title link remain as headings (not links)
    expect(screen.getByText("Card Two")).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Card Two" })).toBeNull();
  });

  it("handles missing titles gracefully by skipping those links", () => {
    const cards: any[] = [
      makeCard({
        slug: "card-1",
        title: "Card One",
        actions: [
          makeLinkItem({
            slug: "missing-title-link",
            title: undefined,
            url: "/missing-title",
            isInternal: true,
          }),
        ],
      }),
    ];

    const data: any = { cards };

    render(<SitemapLayout data={data} />);

    // Card title still renders
    expect(screen.getByText("Card One")).toBeInTheDocument();
    // No link should be rendered for the missing-title link item
    expect(
      screen.queryByRole("link", { name: "missing-title-link" }),
    ).toBeNull();
  });
});
