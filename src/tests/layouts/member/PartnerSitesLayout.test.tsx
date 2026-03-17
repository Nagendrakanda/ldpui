import React from "react";
import { render, screen, fireEvent, within } from "@testing-library/react";
import PartnerSitesLayout from "@/layouts/member/PartnerSitesLayout";
import { UITexts } from "@/utils/constants";

jest.mock("next/image", () => ({
  __esModule: true,
  default: (props: any) => {
    const { alt, ...rest } = props;
    return <img {...rest} alt={alt ?? "test-icon"} />;
  },
}));

jest.mock("@contentful/rich-text-react-renderer", () => ({
  documentToReactComponents: (doc: any) => {
    if (!doc) return null;
    if (typeof doc === "string") return <span>{doc}</span>;
    const text = doc?.content?.[0]?.content?.[0]?.value ?? "Rich text";
    return <span>{text}</span>;
  },
}));

jest.mock("@/utils/commonHelper", () => ({
  getSafeImageSrc: jest.fn((url?: string) => (url ? `safe-${url}` : "")),
  getPaginationRange: jest.fn((current: number, total: number) =>
    Array.from({ length: total }, (_, i) => i + 1),
  ),
}));

const makeDoc = (text: string) => ({
  nodeType: "document",
  content: [
    {
      nodeType: "paragraph",
      content: [{ nodeType: "text", value: text }],
    },
  ],
});

const baseData: any = {
  title: "Partner Sites",
  subTitle: makeDoc("Intro text"),
  icons: [
    {
      fields: {
        icon: { fields: { file: { url: "//external-icon.png" } } },
      },
    },
  ],
  linkSection: [
    {
      fields: {
        slug: "section-a",
        title: "Section A",
        description: makeDoc("Section A description"),
        links: [
          {
            fields: {
              title: "Org 1",
              url: "https://org1.example",
              icons: [
                {
                  fields: {
                    icon: { fields: { file: { url: "//logo1.png" } } },
                  },
                },
              ],
              subTitle: "Org 1 subtitle",
            },
          },
          {
            fields: {
              title: "Org 2",
              url: "https://org2.example",
              image: { fields: { file: { url: "//logo2.png" } } },
              subTitle: "Org 2 subtitle",
            },
          },
          {
            fields: {
              title: "Org 3",
              url: "https://org3.example",
              subTitle: "Org 3 subtitle",
            },
          },
        ],
      },
    },
    {
      fields: {
        slug: "section-b",
        title: "Section B",
        description: "Section B description",
        links: [
          {
            fields: {
              title: "Org 4",
              url: "https://org4.example",
              subTitle: "Org 4 subtitle",
            },
          },
        ],
      },
    },
    {
      fields: {
        slug: "all-programs",
        title: "All Programs",
        description: "All programs description",
        links: [],
      },
    },
  ],
};

const getCommonHelperMocks = () => {
  return jest.requireMock("@/utils/commonHelper");
};

describe("PartnerSitesLayout", () => {
  beforeAll(() => {
    // Mock scrollIntoView for all elements
    globalThis.HTMLElement.prototype.scrollIntoView = function () {};
  });

  beforeEach(() => {
    jest.clearAllMocks();
    const { getSafeImageSrc, getPaginationRange } = getCommonHelperMocks();
    getSafeImageSrc.mockImplementation((url?: string) =>
      url ? `safe-${url}` : "",
    );
    getPaginationRange.mockImplementation((_: number, total: number) =>
      Array.from({ length: total }, (_, i) => i + 1),
    );
  });

  it("renders title, subtitle, cards, external icon, and card logos", () => {
    render(<PartnerSitesLayout data={baseData} />);

    // Header
    expect(screen.getByText("Partner Sites")).toBeInTheDocument();
    expect(screen.getByText("Intro text")).toBeInTheDocument();

    // Active tab description (section A by default)
    expect(screen.getByText("Section A description")).toBeInTheDocument();

    // External link icons (one per card)
    const externalIcons = screen.getAllByAltText(UITexts.externalLink);
    expect(externalIcons.length).toBeGreaterThan(0);

    // Card titles and subtitles
    expect(screen.getByText("Org 1")).toBeInTheDocument();
    expect(screen.getByText("Org 1 subtitle")).toBeInTheDocument();
    expect(screen.getByText("Org 2")).toBeInTheDocument();
    expect(screen.getByText("Org 3")).toBeInTheDocument();

    // Link attributes (accessible name contains Org 1 among other text)
    const link = screen.getByRole("link", { name: /Org 1/ });
    expect(link).toHaveAttribute("href", "https://org1.example");
    expect(link).toHaveAttribute("target", "_blank");
    expect(link).toHaveAttribute("rel", UITexts.noopenerNoreferrer);

    // Logo from icons/image and fallback logo text
    const images = screen.getAllByRole("img");
    const hasSafeLogo1 = images.some((img) =>
      (img as HTMLImageElement).src.includes("safe-//logo1.png"),
    );
    const hasSafeLogo2 = images.some((img) =>
      (img as HTMLImageElement).src.includes("safe-//logo2.png"),
    );
    expect(hasSafeLogo1).toBe(true);
    expect(hasSafeLogo2).toBe(true);

    // Fallback logo text when no image/icons
    expect(screen.getAllByText(UITexts.logo).length).toBeGreaterThan(0);
  });

  it("switches tabs on desktop and mobile, and uses all-programs to aggregate links", () => {
    const { container } = render(<PartnerSitesLayout data={baseData} />);

    // Desktop tabs: switch to Section B
    const sectionBTab = screen.getByRole("button", { name: "Section B" });
    fireEvent.click(sectionBTab);

    expect(screen.getByText("Section B description")).toBeInTheDocument();

    // All Programs tab aggregates links from all sections
    const allProgramsTab = screen.getByRole("button", {
      name: "All Programs",
    });
    fireEvent.click(allProgramsTab);

    // Org 4 is from Section B and should now be visible under All Programs
    expect(screen.getByText("Org 4")).toBeInTheDocument();

    // Mobile dropdown: open and select Section A again
    const mobileTabs = container.querySelector(".mobile-tabs") as HTMLElement;
    const trigger = within(mobileTabs).getByRole("button");
    fireEvent.click(trigger);

    const mobileSectionAButton = within(mobileTabs).getByRole("button", {
      name: "Section A",
    });
    fireEvent.click(mobileSectionAButton);

    expect(screen.getByText("Section A description")).toBeInTheDocument();
  });
});
