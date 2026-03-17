import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { BLOCKS, INLINES } from "@contentful/rich-text-types";
import ComplianceSteps from "@/layouts/provider/ComplianceSteps";

jest.mock("next/image", () => ({
  __esModule: true,
  default: (props: any) => {
    const { fill, ...rest } = props;
    return <img {...rest} alt={props.alt ?? ""} />;
  },
}));

jest.mock("next/link", () => ({
  __esModule: true,
  default: ({ href, children, ...rest }: any) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));

jest.mock("@/utils/commonHelper", () => ({
  getLinkTarget: (isInternal: boolean) => (isInternal ? "_self" : "_blank"),
  getLinkTargetExternal: (isExternal: boolean) =>
    isExternal ? "_blank" : "_self",
  getSafeImageSrc: (url: string) =>
    url?.startsWith("//") ? `https:${url}` : (url ?? ""),
  isExternalLink: (url: string) => /^https?:\/\//.test(url ?? ""),
}));

jest.mock("@/utils/getPdfUrl", () => ({
  getPdfUrl: (fileName: string) => `/resources/documents/${fileName}`,
}));

jest.mock("@/components/CommonPdfCard", () => ({
  __esModule: true,
  default: ({ title, url }: any) => (
    <a href={url} data-testid="common-pdf-card">
      {title}
    </a>
  ),
}));

jest.mock("@contentful/rich-text-react-renderer", () => ({
  documentToReactComponents: (value: any, options?: any) => {
    const mode = value?.__mode;
    if (!options?.renderNode) return <span>plain</span>;

    if (mode === "hyperlink") {
      return options.renderNode[INLINES.HYPERLINK](
        { data: { uri: "https://example.com/form" } },
        "Submit Online",
      );
    }

    if (mode === "inline-link-pdf") {
      return options.renderNode[BLOCKS.PARAGRAPH](
        {
          content: [
            {
              nodeType: INLINES.EMBEDDED_ENTRY,
              data: {
                target: {
                  sys: { contentType: { sys: { id: "link" } } },
                  fields: {
                    title: "Step 2 PDF",
                    isInternal: false,
                    files: {
                      fields: {
                        file: {
                          fileName: "step2.pdf",
                          url: "//cdn.example.com/step2.pdf",
                        },
                      },
                    },
                  },
                },
              },
            },
            {
              nodeType: INLINES.EMBEDDED_ENTRY,
              data: {
                target: {
                  sys: { contentType: { sys: { id: "iconText" } } },
                  fields: {
                    slug: "pdf-icon",
                    icon: {
                      fields: {
                        title: "PDF",
                        file: { url: "//cdn.example.com/pdf.png" },
                      },
                    },
                  },
                },
              },
            },
          ],
        },
        "child",
      );
    }

    if (mode === "embedded-inline") {
      return options.renderNode[INLINES.EMBEDDED_ENTRY]({
        data: {
          target: {
            sys: { contentType: { sys: { id: "link" } } },
            fields: {
              title: "Inline Step 2 Link",
              isInternal: true,
              files: {
                fields: {
                  file: {
                    fileName: "inline-step2.pdf",
                    url: "//cdn.example.com/inline-step2.pdf",
                  },
                },
              },
            },
          },
        },
      });
    }

    if (mode === "embedded-block") {
      return options.renderNode[BLOCKS.EMBEDDED_ENTRY]({
        data: {
          target: {
            fields: {
              title: "Block Action",
              icon: {
                fields: {
                  title: "Action Icon",
                  file: { url: "//cdn.example.com/action.png" },
                },
              },
              link: [
                {
                  fields: {
                    url: "/action-url",
                    isInternal: true,
                  },
                },
              ],
            },
          },
        },
      });
    }

    return <span>rich</span>;
  },
}));

const makeAction = (title = "Action", url = "/url", isInternal = false) => ({
  fields: {
    title,
    url,
    isInternal,
    icons: [
      {
        fields: {
          icon: {
            fields: { file: { url: "//cdn.example.com/icon-left.png" } },
          },
        },
      },
      {
        fields: {
          icon: {
            fields: { file: { url: "//cdn.example.com/icon-right.png" } },
          },
        },
      },
    ],
    files: {
      fields: {
        file: { fileName: "action.pdf", url: "//cdn.example.com/action.pdf" },
      },
    },
  },
});

const data: any = {
  sections: [
    {
      fields: {
        title: "Step One",
        subTitle: { __mode: "hyperlink" },
        icons: [
          { fields: { icon: { fields: { file: { url: "//plus.png" } } } } },
          { fields: { icon: { fields: { file: { url: "//minus.png" } } } } },
        ],
        accordians: [
          {
            fields: {
              slug: "acc-1",
              title: "Accordion 1",
              cardContent: [
                {
                  fields: {
                    title: "Card 1",
                    actions: [makeAction("Card Action", "/card-action", true)],
                  },
                },
              ],
              actions: [makeAction("Standalone Action", "/standalone", false)],
            },
          },
        ],
      },
    },
    {
      fields: {
        title: "Step Two",
        subTitle: { __mode: "inline-link-pdf" },
        description: { __mode: "embedded-inline" },
        sections: [
          {
            fields: {
              slug: "s2",
              subTitle: { __mode: "embedded-block" },
              cards: [
                {
                  fields: {
                    title: "First Step2 Card",
                    actions: [
                      {
                        fields: {
                          title: "Open Step2 Card",
                          url: "/step2-first",
                          isInternal: true,
                        },
                      },
                    ],
                  },
                },
                {
                  fields: {
                    title: "Second Step2 Card",
                    subTitle: { __mode: "hyperlink" },
                    content: { __mode: "hyperlink" },
                    icons: [
                      {
                        fields: {
                          icon: {
                            fields: {
                              file: { url: "//step2-left.png" },
                            },
                          },
                        },
                      },
                    ],
                    actions: [
                      {
                        fields: {
                          title: "Download Step2",
                          files: {
                            fields: {
                              file: {
                                fileName: "download.pdf",
                                url: "//cdn.example.com/download.pdf",
                              },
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
        cards: [
          {
            fields: {
              title: "Bottom Card",
              icons: [
                {
                  fields: {
                    icon: { fields: { file: { url: "//bottom-icon.png" } } },
                  },
                },
              ],
              subTitle: { __mode: "hyperlink" },
            },
          },
        ],
      },
    },
    {
      fields: {
        title: "Step Three",
        subTitle: { __mode: "hyperlink" },
      },
    },
  ],
};

describe("ComplianceSteps", () => {
  it("renders step headings and accordion interactions", () => {
    render(<ComplianceSteps data={data} />);
    expect(screen.getByText("Step One")).toBeInTheDocument();
    expect(screen.getByText("Step Two")).toBeInTheDocument();
    expect(screen.getByText("Step Three")).toBeInTheDocument();

    const accBtn = screen.getByRole("button", { name: /Accordion 1/i });
    fireEvent.click(accBtn);
    expect(screen.getByText("Card 1")).toBeInTheDocument();
    expect(screen.getByText("Standalone Action")).toBeInTheDocument();
  });

  it("renders step-two rich content and card variants", () => {
    render(<ComplianceSteps data={data} />);
    expect(screen.getByText("Step 2 PDF")).toBeInTheDocument();
    expect(screen.getByText("Inline Step 2 Link")).toBeInTheDocument();
    expect(screen.getByText("First Step2 Card")).toBeInTheDocument();
    expect(screen.getByText("Second Step2 Card")).toBeInTheDocument();
    expect(screen.getByTestId("common-pdf-card")).toBeInTheDocument();
  });

  it("returns null when data is missing", () => {
    const { container } = render(<ComplianceSteps data={undefined as any} />);
    expect(container.firstChild).toBeNull();
  });
});
