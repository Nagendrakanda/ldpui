import React from "react";
import { render, screen, fireEvent, act } from "@testing-library/react";
import { BLOCKS } from "@contentful/rich-text-types";
import FaqLayout, { createRichTextOptions } from "@/layouts/common/FaqLayout";
import { UITexts } from "@/utils/constants";

jest.mock("next/image", () => ({
  __esModule: true,
  default: (props: any) => {
    const { alt, ...rest } = props;
    return <img {...rest} alt={alt ?? "test-icon"} />;
  },
}));

jest.mock("next/navigation", () => {
  const push = jest.fn();
  return {
    __esModule: true,
    useRouter: jest.fn(() => ({ push })),
  };
});

jest.mock("next/link", () => {
  return (props: any = {}) => {
    const { href = "#", children, ...rest } = props || {};
    return (
      <a href={href} {...rest}>
        {children}
      </a>
    );
  };
});

jest.mock("@/utils/commonHelper", () => ({
  getLinkTargetProps: jest.fn(() => ({})),
  getSafeImageSrc: jest.fn((url: string | undefined) =>
    !url ? "" : url.startsWith("//") ? `https:${url}` : url,
  ),
  isExternalLink: jest.fn((url: string) => url.startsWith("http")),
  isInternalUrl: jest.fn((url: string) => url.startsWith("/")),
}));

jest.mock("@contentful/rich-text-react-renderer", () => ({
  __esModule: true,
  documentToReactComponents: (node: any) => (
    <span data-testid="rich-text">
      {typeof node === "string" ? node : "rich"}
    </span>
  ),
}));

const makeFaqEntry = (
  slug: string,
  title: string,
  description: any = "Answer",
  cardContent: any[] = [],
) => ({
  fields: {
    slug,
    title,
    description,
    cardContent,
  },
});

const baseData = {
  title: "FAQ Title",
  accordians: [
    makeFaqEntry("q1", "Question 1"),
    makeFaqEntry("q2", "Question 2"),
  ],
  icons: [
    { fields: { icon: { fields: { file: { url: "//plus.png" } } } } },
    { fields: { icon: { fields: { file: { url: "//minus.png" } } } } },
  ],
  primaryContent: "Footer content",
} as any;

describe("FaqLayout", () => {
  beforeEach(() => {
    sessionStorage.clear();
    Object.defineProperty(window, "scrollTo", {
      configurable: true,
      value: jest.fn(),
      writable: true,
    });
  });

  it("renders title, expand button, and primary content", () => {
    render(<FaqLayout data={baseData} />);

    expect(screen.getByText("FAQ Title")).toBeInTheDocument();

    const toggleAllButton = screen.getByRole("button", {
      name: UITexts.expand,
    });
    expect(toggleAllButton).toHaveAttribute("aria-expanded", "false");

    expect(screen.getAllByTestId("rich-text")[0]).toBeInTheDocument();
  });

  it("toggles individual accordion items", () => {
    render(<FaqLayout data={baseData} />);

    const questionButton = screen.getByRole("button", {
      name: /Question 1/,
    });
    fireEvent.click(questionButton);

    const panelId = `${UITexts.panel}-q1-0`;
    expect(document.getElementById(panelId)).toBeInTheDocument();

    fireEvent.click(questionButton);
    expect(document.getElementById(panelId)).toBeNull();
  });

  it("expands and collapses all items with toggle all button", () => {
    render(<FaqLayout data={baseData} />);

    const toggleAllButton = screen.getByRole("button", {
      name: UITexts.expand,
    });

    // initially, no answers are visible
    expect(document.querySelectorAll(".faq-answer").length).toBe(0);

    fireEvent.click(toggleAllButton);
    expect(toggleAllButton).toHaveAttribute("aria-expanded", "true");

    // all answers should now be visible
    expect(document.querySelectorAll(".faq-answer").length).toBeGreaterThan(0);

    fireEvent.click(toggleAllButton);
    expect(toggleAllButton).toHaveAttribute("aria-expanded", "false");
    expect(document.querySelectorAll(".faq-answer").length).toBe(0);
  });

  it("renders cardContent when present for an open FAQ", () => {
    const cardContent = [
      {
        fields: {
          title: "Card Title",
          subTitle: "Card Subtitle",
          icons: [
            {
              fields: {
                icon: { fields: { file: { url: "//card-icon.png" } } },
              },
            },
          ],
        },
      },
    ];

    const dataWithCard = {
      ...baseData,
      accordians: [makeFaqEntry("q1", "Question 1", null, cardContent)],
    };

    render(<FaqLayout data={dataWithCard} />);

    const questionButton = screen.getByRole("button", {
      name: /Question 1/,
    });
    fireEvent.click(questionButton);

    expect(screen.getByText("Card Title")).toBeInTheDocument();
  });

  it("renders embedded inline entries with icon and title", () => {
    const mockRouter: any = { push: jest.fn() };
    const options = createRichTextOptions(mockRouter, true);
    const embeddedRenderer = options.renderNode![UITexts.embeddedEntryInline];

    const element = embeddedRenderer({
      data: {
        target: {
          fields: {
            title: "Embedded Title",
            icon: { fields: { file: { url: "//embedded.png" } } },
          },
        },
      },
    });

    const { getByAltText, getByText } = render(element as React.ReactElement);
    expect(getByAltText("Embedded Title")).toBeInTheDocument();
    expect(getByText("Embedded Title")).toBeInTheDocument();
  });

  it("maps embedded assets to action links by order", () => {
    const mockRouter: any = { push: jest.fn() };
    const options = createRichTextOptions(mockRouter, true, undefined, [
      {
        fields: {
          link: [{ fields: { url: "https://example.com/first" } }],
        },
      },
      {
        fields: {
          link: [{ fields: { url: "https://example.com/second" } }],
        },
      },
    ]);

    const embeddedAssetRenderer = options.renderNode![BLOCKS.EMBEDDED_ASSET];

    const firstElement = embeddedAssetRenderer({
      data: {
        target: {
          fields: {
            title: "First asset",
            file: { url: "//first.png" },
          },
        },
      },
    });

    const secondElement = embeddedAssetRenderer({
      data: {
        target: {
          fields: {
            title: "Second asset",
            file: { url: "//second.png" },
          },
        },
      },
    });

    const { getByRole } = render(
      <div>
        {firstElement as React.ReactElement}
        {secondElement as React.ReactElement}
      </div>,
    );

    const firstLink = getByRole("link", { name: "First asset" });
    const secondLink = getByRole("link", { name: "Second asset" });

    expect(firstLink).toHaveAttribute("href", "https://example.com/first");
    expect(secondLink).toHaveAttribute("href", "https://example.com/second");
  });

  it("renders headings with primary text color", () => {
    const mockRouter: any = { push: jest.fn() };
    const options = createRichTextOptions(mockRouter, true);

    const levels = [
      BLOCKS.HEADING_1,
      BLOCKS.HEADING_2,
      BLOCKS.HEADING_3,
      BLOCKS.HEADING_4,
      BLOCKS.HEADING_5,
      BLOCKS.HEADING_6,
    ];

    levels.forEach((level, index) => {
      const renderer = options.renderNode![level];
      const el: any = renderer(
        {
          nodeType: BLOCKS.DOCUMENT,
          content: [],
          data: {},
        },
        `Heading ${index + 1}`,
      );
      expect(el.type).toBe(`h${index + 1}`);
      expect(el.props.className).toContain("text-primary");
    });
  });

  it("restores expanded state and scroll position from sessionStorage", () => {
    jest.useFakeTimers();
    sessionStorage.setItem("faq-expanded-ids", JSON.stringify(["q1-0"]));
    sessionStorage.setItem("faq-scroll-y", "200");

    render(<FaqLayout data={baseData} />);

    expect(document.getElementById("panel-q1-0")).toBeInTheDocument();

    act(() => {
      jest.runAllTimers();
    });

    expect(window.scrollTo).toHaveBeenCalledWith({
      top: 200,
      behavior: "instant",
    });
    expect(sessionStorage.getItem("faq-expanded-ids")).toBeNull();
    expect(sessionStorage.getItem("faq-scroll-y")).toBeNull();

    jest.useRealTimers();
  });

  it("opens accordion from URL hash and scrolls into view", () => {
    jest.useFakeTimers();
    const originalHash = window.location.hash;
    window.location.hash = "#q2-1";

    if (!Element.prototype.scrollIntoView) {
      Object.defineProperty(Element.prototype, "scrollIntoView", {
        configurable: true,
        value: jest.fn(),
      });
    }
    const scrollIntoViewSpy = jest.spyOn(
      Element.prototype,
      "scrollIntoView",
    );

    render(<FaqLayout data={baseData} />);

    expect(document.getElementById("panel-q2-1")).toBeInTheDocument();

    act(() => {
      jest.runAllTimers();
    });

    expect(scrollIntoViewSpy).toHaveBeenCalled();

    scrollIntoViewSpy.mockRestore();
    window.location.hash = originalHash;
    jest.useRealTimers();
  });
});
