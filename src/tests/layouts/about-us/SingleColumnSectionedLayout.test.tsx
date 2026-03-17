import React from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import { INLINES } from "@contentful/rich-text-types";
import PrivacyProgramPage from "@/layouts/about-us/SingleColumnSectionedLayout";
import { UITexts } from "@/utils/constants";

let lastOptions: any;

jest.mock("next/image", () => ({
  __esModule: true,
  default: (props: any) => {
    const { alt, ...rest } = props;
    return <img {...rest} alt={alt ?? "test-icon"} />;
  },
}));

jest.mock("@fortawesome/react-fontawesome", () => ({
  FontAwesomeIcon: (props: any) => <span data-testid="icon" {...props} />,
}));

jest.mock("@contentful/rich-text-react-renderer", () => {
  const React = require("react");
  return {
    __esModule: true,
    documentToReactComponents: (node: any, options?: any) => {
      if (options) {
        lastOptions = options;
      }
      return React.createElement(
        "span",
        { "data-testid": "rich-text" },
        typeof node === "string" ? node : "rich",
      );
    },
  };
});

jest.mock("@/components/FormComponent", () => (props: any) => (
  <div data-testid="form-component">FORM:{props.data.slug}</div>
));

jest.mock("@/utils/commonHelper", () => ({
  getSafeImageSrc: jest.fn((url?: string) => (url ? `safe-${url}` : "")),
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

const getCommonHelperMocks = () => {
  return jest.requireMock("@/utils/commonHelper");
};

describe("SingleColumnSectionedLayout (PrivacyProgramPage)", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    lastOptions = undefined;
  });

  it("returns null when data is missing", () => {
    const { container } = render(
      <PrivacyProgramPage data={undefined as any} />,
    );
    expect(container.firstChild).toBeNull();
  });

  it("renders cards, sections, opens and closes form, and shows info section icons", () => {
    const data: any = {
      cards: [
        {
          sys: { id: "card1" },
          fields: {
            title: "Privacy Card 1",
            actions: [
              {
                fields: {
                  url: "/card-1",
                },
              },
            ],
          },
        },
      ],
      sections: [
        {
          sys: { id: "sec1" },
          fields: {
            slug: "sec1",
            title: "Section 1",
            subTitle: makeDoc("Sub 1"),
            description: makeDoc("Desc 1"),
            actions: [
              {
                sys: { id: "act1" },
                fields: {
                  slug: "open-form",
                  title: "Open form",
                },
              },
              {
                sys: { id: "act2" },
                fields: {
                  slug: "close-form",
                  title: "Close form",
                },
              },
            ],
            sections: [
              {
                fields: { title: "Nested section" },
              },
            ],
          },
        },
        {
          sys: { id: "sec2" },
          fields: {
            slug: "sec2",
            title: "Section 2",
            subTitle: makeDoc("Sub 2"),
            description: makeDoc("Desc 2"),
            actions: [],
          },
        },
        {
          sys: { id: "sec3" },
          fields: {
            slug: "sec3",
            title: "Info Section",
            subTitle: makeDoc("Sub 3"),
            primaryContent: makeDoc("Info heading"),
            cards: [
              {
                sys: { id: "info1" },
                fields: {
                  title: "Info 1",
                  content: makeDoc("Info content"),
                  icons: [
                    {
                      fields: {
                        icon: {
                          fields: {
                            file: { url: "//info-icon.png" },
                            title: "Info Icon",
                          },
                        },
                      },
                    },
                  ],
                },
              },
            ],
          },
        },
      ],
    };

    const { getSafeImageSrc } = getCommonHelperMocks();

    render(<PrivacyProgramPage data={data} />);

    // Card row
    const cardLink = screen.getByRole("link", { name: /Privacy Card 1/ });
    expect(cardLink).toHaveAttribute("href", "/card-1");

    // Sections rendered with titles and rich text containers
    expect(screen.getByText("Section 1")).toBeInTheDocument();
    expect(screen.getByText("Section 2")).toBeInTheDocument();
    // Rich-text spans rendered for subtitles/descriptions
    expect(screen.getAllByTestId("rich-text").length).toBeGreaterThan(0);

    // Open form
    const openButton = screen.getByRole("button", { name: "Open form" });
    fireEvent.click(openButton);

    const closeButton = screen.getByRole("button", { name: "Close form" });
    expect(closeButton).toHaveAttribute("aria-expanded", "true");

    const form = screen.getByTestId("form-component");
    expect(form).toBeInTheDocument();
    expect(form.textContent).toContain("sec1");

    // Close form
    fireEvent.click(closeButton);
    expect(screen.queryByTestId("form-component")).toBeNull();

    // Info section
    expect(screen.getByText("Info 1")).toBeInTheDocument();

    const infoIcon = screen.getByAltText("Info Icon") as HTMLImageElement;
    expect(infoIcon.src).toContain("safe-//info-icon.png");
    expect(getSafeImageSrc).toHaveBeenCalledWith("//info-icon.png");

    // Labels for ARIA regions
    expect(
      document.querySelector(
        `[aria-labelledby="${UITexts.cardsHeadingLabel}"]`,
      ),
    ).not.toBeNull();
    expect(
      document.querySelector(
        `[aria-labelledby="${UITexts.sectionHeadingLabel}"]`,
      ),
    ).not.toBeNull();
    expect(
      document.querySelector(`[aria-labelledby="${UITexts.infoHeadingLabel}"]`),
    ).not.toBeNull();
  });

  it("executes embedded entry rich-text renderer", () => {
    const data: any = {
      cards: [],
      sections: [
        {
          sys: { id: "sec1" },
          fields: {
            slug: "sec1",
            title: "Section 1",
            subTitle: makeDoc("Sub 1"),
            description: makeDoc("Desc 1"),
            actions: [],
          },
        },
      ],
    };

    const { getSafeImageSrc } = getCommonHelperMocks();

    render(<PrivacyProgramPage data={data} />);

    expect(lastOptions).toBeDefined();

    const embeddedRenderer = lastOptions.renderNode[INLINES.EMBEDDED_ENTRY];

    const el: any = embeddedRenderer({
      data: {
        target: {
          fields: {
            icon: {
              fields: {
                file: { url: "//inline-icon.png" },
                title: "Inline Icon",
              },
            },
          },
        },
      },
    });

    const { getByAltText } = render(el);
    const inlineImg = getByAltText("Inline Icon") as HTMLImageElement;
    expect(inlineImg.src).toContain("safe-//inline-icon.png");
    expect(getSafeImageSrc).toHaveBeenCalledWith("//inline-icon.png");

    const nullResult = embeddedRenderer({
      data: { target: { fields: {} } },
    });
    expect(nullResult).toBeNull();
  });
});
