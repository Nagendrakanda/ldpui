import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { BLOCKS, INLINES } from "@contentful/rich-text-types";
import ContentLayout from "@/layouts/common/ContentLayout";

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
  getSafeImageSrc: (url: string) =>
    url?.startsWith("//") ? `https:${url}` : (url ?? ""),
  getLinkTargetProps: (isInternal?: boolean) =>
    isInternal
      ? { target: "_self" }
      : { target: "_blank", rel: "noopener noreferrer" },
  isPdfUrl: (url: string) => /\.pdf($|\?)/i.test(url || ""),
}));

jest.mock("@/utils/getPdfUrl", () => ({
  getPdfUrl: (fileName: string) => `/resources/documents/${fileName}`,
}));

jest.mock("@contentful/rich-text-react-renderer", () => ({
  documentToReactComponents: (value: any, options?: any) => {
    if (!options?.renderNode) return <span>rendered</span>;

    const mode = value?.__mode;
    if (mode === "table-cell") {
      const cellRenderer = options.renderNode[BLOCKS.TABLE_CELL];
      return cellRenderer({ data: {} }, [
        <p key="p1">
          <strong>Header A</strong>
        </p>,
        <b key="b1">Header B</b>,
      ]);
    }
    if (mode === "table") {
      return options.renderNode[BLOCKS.TABLE](
        { data: {} },
        <tr>
          <td>Col</td>
        </tr>,
      );
    }
    if (mode === "hyperlink-internal") {
      return options.renderNode[INLINES.HYPERLINK](
        { data: { uri: "/internal-path" } },
        "Internal Link",
      );
    }
    if (mode === "hyperlink-pdf") {
      return options.renderNode[INLINES.HYPERLINK](
        { data: { uri: "https://cdn.example.com/file.pdf" } },
        "PDF Link",
      );
    }
    if (mode === "paragraph-inline-pdf") {
      const paragraphNode = {
        content: [
          {
            nodeType: INLINES.EMBEDDED_ENTRY,
            data: {
              target: {
                sys: { contentType: { sys: { id: "link" } } },
                fields: {
                  title: "Download Brochure",
                  isInternal: false,
                  files: {
                    fields: {
                      file: {
                        fileName: "brochure.pdf",
                        url: "//cdn.example.com/brochure.pdf",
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
                  title: "PDF Icon Label",
                  slug: "pdf-icon",
                  icon: {
                    fields: {
                      title: "PDF",
                      file: { url: "//cdn.example.com/pdf-icon.png" },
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
                sys: { contentType: { sys: { id: "link" } } },
                fields: { title: "Download Brochure" },
              },
            },
          },
        ],
      };
      return options.renderNode[BLOCKS.PARAGRAPH](paragraphNode, "child");
    }
    if (mode === "embedded-icon-image") {
      return options.renderNode[INLINES.EMBEDDED_ENTRY]({
        data: {
          target: {
            sys: { contentType: { sys: { id: "iconText" } } },
            fields: {
              icon: {
                fields: {
                  title: "Small Icon",
                  file: { url: "//cdn.example.com/small.png" },
                },
              },
            },
          },
        },
      });
    }
    if (mode === "embedded-icon-fallback-link") {
      return options.renderNode[INLINES.EMBEDDED_ENTRY]({
        data: {
          target: {
            sys: { contentType: { sys: { id: "iconText" } } },
            fields: {
              title: "Fallback CTA",
              url: "https://example.com/cta",
              isInternal: false,
            },
          },
        },
      });
    }
    if (mode === "embedded-link-file") {
      return options.renderNode[INLINES.EMBEDDED_ENTRY]({
        data: {
          target: {
            sys: { contentType: { sys: { id: "link" } } },
            fields: {
              title: "Inline PDF Link",
              isInternal: true,
              icon: {
                fields: {
                  file: { url: "//cdn.example.com/pdf-inline.png" },
                },
              },
              files: {
                fields: {
                  file: {
                    fileName: "inline.pdf",
                    url: "//cdn.example.com/inline.pdf",
                  },
                },
              },
            },
          },
        },
      });
    }
    if (mode === "embedded-other-button") {
      return options.renderNode[INLINES.EMBEDDED_ENTRY]({
        data: {
          target: {
            sys: { contentType: { sys: { id: "other" } } },
            fields: {
              title: "Apply Now",
              url: "https://example.com/apply",
              type: ["Outline"],
              isInternal: false,
            },
          },
        },
      });
    }
    if (mode === "asset-hyperlink") {
      return options.renderNode[INLINES.ASSET_HYPERLINK](
        {
          data: {
            target: {
              fields: {
                title: "Asset Title",
                file: {
                  fileName: "asset-guide.pdf",
                  url: "//cdn.example.com/asset-guide.pdf",
                },
              },
            },
          },
        },
        "Asset Link Text",
      );
    }

    return <span>rendered</span>;
  },
}));

const baseData: any = {
  title: "Main Title",
  subTitle: { __mode: "table-cell" },
  secondaryContent: { __mode: "table" },
  description: { __mode: "hyperlink-internal" },
  primaryContent: { __mode: "hyperlink-pdf" },
  actions: [
    {
      fields: {
        title: "Primary CTA",
        type: ["primary"],
        link: [{ fields: { url: "/cta", isInternal: true } }],
      },
    },
  ],
  accordians: [
    {
      sys: { id: "acc-1" },
      fields: {
        title: "Accordion A",
        description: { __mode: "paragraph-inline-pdf" },
      },
    },
  ],
  cards: [
    {
      sys: { id: "card-1" },
      fields: {
        title: "Card A",
        subTitle: { __mode: "embedded-icon-image" },
        content: { __mode: "embedded-link-file" },
        icons: [
          {
            fields: {
              icon: {
                fields: {
                  title: "pdf",
                  file: { url: "//cdn.example.com/pdf.png" },
                },
              },
            },
          },
          {
            fields: {
              icon: {
                fields: {
                  title: "externalLink",
                  file: { url: "//cdn.example.com/external.png" },
                },
              },
            },
          },
          {
            fields: {
              icon: {
                fields: {
                  title: "check",
                  file: { url: "//cdn.example.com/check.png" },
                },
              },
            },
          },
        ],
        bulletPoints: ["Point 1"],
      },
    },
  ],
  sections: [
    {
      fields: {
        cards: [
          {
            sys: { id: "contact-1" },
            fields: {
              title: "Contact Us",
              content: { __mode: "embedded-other-button" },
              icons: [
                {
                  fields: {
                    icon: {
                      fields: {
                        file: { url: "//cdn.example.com/contact.png" },
                      },
                    },
                  },
                },
              ],
              actions: [
                {
                  fields: {
                    title: "Visit site",
                    url: "https://example.com",
                    icons: [
                      {
                        fields: {
                          icon: {
                            fields: {
                              file: { url: "//cdn.example.com/ext-link.png" },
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
      },
    },
  ],
  theme: [{ fields: { dynamicStyles: { paddingTop: true } } }],
};

describe("ContentLayout", () => {
  it("renders core sections and rich text branches", () => {
    render(<ContentLayout data={baseData} />);

    expect(screen.getByText("Main Title")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Internal Link" })).toHaveAttribute(
      "href",
      "/internal-path",
    );
    expect(screen.getByRole("link", { name: "PDF Link" })).toHaveAttribute(
      "href",
      "https://cdn.example.com/file.pdf",
    );
    expect(screen.getByRole("link", { name: "Primary CTA" })).toHaveAttribute(
      "href",
      "/cta",
    );
    expect(screen.getByText("Card A")).toBeInTheDocument();
    expect(screen.getByText("Point 1")).toBeInTheDocument();
    expect(screen.getByText("Contact Us")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Visit site/i })).toHaveAttribute(
      "href",
      "https://example.com",
    );
  });

  it("toggles accordion and renders inline pdf entry content", () => {
    render(<ContentLayout data={baseData} />);
    const button = screen.getByRole("button", { name: /Accordion A/i });
    expect(button).toHaveAttribute("aria-expanded", "false");
    fireEvent.click(button);
    expect(button).toHaveAttribute("aria-expanded", "true");
    expect(screen.getAllByText("Download Brochure").length).toBeGreaterThan(0);
  });

  it("handles additional embedded fallback and asset hyperlink branches", () => {
    render(
      <ContentLayout
        data={{
          ...baseData,
          description: { __mode: "asset-hyperlink" },
          primaryContent: { __mode: "embedded-icon-fallback-link" },
        }}
      />,
    );

    expect(screen.getByRole("link", { name: "Asset Title" })).toHaveAttribute(
      "href",
      "/resources/documents/asset-guide.pdf",
    );
    expect(screen.getByRole("link", { name: "Fallback CTA" })).toHaveAttribute(
      "href",
      "https://example.com/cta",
    );
  });
});
