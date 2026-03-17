import React from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import { BLOCKS, INLINES } from "@contentful/rich-text-types";
import SplitContentLayout from "@/layouts/common/SplitContentLayout";
import { UITexts } from "@/utils/constants";

let lastOptions: any;

jest.mock("next/image", () => ({
  __esModule: true,
  default: (props: any) => {
    const { alt, ...rest } = props;
    return <img {...rest} alt={alt ?? "test-icon"} />;
  },
}));

jest.mock("next/link", () => {
  return ({ href, children, className, target, rel }: any) => (
    <a href={href} className={className} target={target} rel={rel}>
      {children}
    </a>
  );
});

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

jest.mock("@/utils/commonHelper", () => ({
  getSafeImageSrc: jest.fn((url?: string) => (url ? `safe-${url}` : "")),
  getLinkTargetProps: jest.fn((isExternal?: boolean) =>
    isExternal
      ? { target: "_blank", rel: UITexts.noopenerNoreferrer }
      : { target: "_self" },
  ),
  isExternalLink: jest.fn((url?: string) => !!url && url.startsWith("http")),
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

describe("SplitContentLayout", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    lastOptions = undefined;
  });

  it("renders primary content with image, primary action link, opens video modal and closes with Escape", () => {
    const data: any = {
      title: "Create your account",
      description: makeDoc("Description text"),
      actions: [
        {
          fields: {
            title: "Primary Action",
            url: "https://example.com/primary",
            link: [
              {
                fields: { url: "/primary-internal" },
              },
            ],
          },
        },
        {
          fields: {
            title: "Video Action",
            files: {
              fields: {
                file: { url: "//video.mp4" },
              },
            },
          },
        },
      ],
      cards: [],
      primaryImage: [
        {
          fields: {
            file: { url: "//primary-image.png" },
          },
        },
      ],
    };

    const { getLinkTargetProps, isExternalLink } = getCommonHelperMocks();

    render(<SplitContentLayout data={data} />);

    // Title and description
    expect(screen.getByText("Create your account")).toBeInTheDocument();
    expect(screen.getByTestId("rich-text")).toBeInTheDocument();

    // Primary action link uses link[0].fields.url and target props
    const primaryLink = screen.getByRole("link", {
      name: "Primary Action",
    });
    expect(primaryLink).toHaveAttribute("href", "/primary-internal");
    expect(isExternalLink).toHaveBeenCalledWith("https://example.com/primary");
    expect(getLinkTargetProps).toHaveBeenCalled();

    // Primary image button opens modal
    const imgButton = screen.getByRole("button", {
      name: UITexts.playVideo,
    });
    fireEvent.click(imgButton);

    // Video modal appears with close buttons and video element
    const closeButtons = screen.getAllByRole("button", { name: UITexts.close });
    expect(closeButtons.length).toBeGreaterThan(0);
    const videoEl = document.querySelector("video");
    expect(videoEl).not.toBeNull();
    if (videoEl) {
      expect(videoEl.getAttribute("src")).toBe("safe-//video.mp4");
      expect(videoEl.getAttribute("preload")).toBe(UITexts.metadata);
      expect(videoEl.getAttribute("controlsList")).toBe(UITexts.nodownload);
    }

    // ESC key closes modal via effect handler
    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.queryByRole("button", { name: UITexts.close })).toBeNull();
  });

  it("renders card layout when no primary image and uses card action link", () => {
    const data: any = {
      title: "Create your account",
      description: makeDoc("Description text"),
      actions: [],
      primaryImage: [],
      cards: [
        {
          fields: {
            title: "Card Title",
            subTitle: makeDoc("Card subtitle"),
            actions: [
              {
                fields: {
                  title: "Card Action",
                  url: "/card-action",
                  link: [
                    {
                      fields: { url: "/card-action-internal" },
                    },
                  ],
                },
              },
            ],
          },
        },
      ],
    };

    const { getLinkTargetProps, isExternalLink } = getCommonHelperMocks();

    render(<SplitContentLayout data={data} />);

    expect(screen.getByText("Card Title")).toBeInTheDocument();
    expect(screen.getAllByTestId("rich-text").length).toBeGreaterThan(0);

    const cardLink = screen.getByRole("link", { name: "Card Action" });
    expect(cardLink).toHaveAttribute("href", "/card-action-internal");
    expect(isExternalLink).toHaveBeenCalledWith("/card-action");
    expect(getLinkTargetProps).toHaveBeenCalled();

    // No primary image rendered
    expect(screen.queryByRole("img")).toBeNull();
  });

  it("executes rich-text paragraph and embedded entry renderers", () => {
    const data: any = {
      title: "Create your account",
      description: makeDoc("Description text"),
      actions: [],
      primaryImage: [],
      cards: [],
    };

    const { getSafeImageSrc } = getCommonHelperMocks();

    render(<SplitContentLayout data={data} />);

    expect(lastOptions).toBeDefined();

    const paragraphRenderer = lastOptions.renderNode[BLOCKS.PARAGRAPH];
    const paragraphEl: any = paragraphRenderer(null, "Child text");
    expect(paragraphEl.type).toBe("div");
    expect(paragraphEl.props.className).toContain("d-flex");

    const embeddedRenderer = lastOptions.renderNode[INLINES.EMBEDDED_ENTRY];
    const embeddedEl: any = embeddedRenderer({
      data: {
        target: {
          fields: {
            icon: {
              fields: {
                file: { url: "//icon.png" },
              },
            },
          },
        },
      },
    });

    const { getByAltText } = render(embeddedEl);
    const iconImg = getByAltText(UITexts.icon) as HTMLImageElement;
    expect(iconImg.src).toContain("safe-//icon.png");
    expect(getSafeImageSrc).toHaveBeenCalledWith("//icon.png");

    const nullResult = embeddedRenderer({
      data: { target: { fields: {} } },
    });
    expect(nullResult).toBeNull();
  });
});
