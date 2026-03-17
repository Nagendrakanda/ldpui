import React from "react";
import { render, screen } from "@testing-library/react";
import { BLOCKS, INLINES, MARKS } from "@contentful/rich-text-types";
import DynamicFormComponent from "@/layouts/common/DynamicForm";
import { UITexts } from "@/utils/constants";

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
  getLinkTarget: (isInternal?: boolean) => (isInternal ? "_self" : "_blank"),
}));

jest.mock("@/utils/getPdfUrl", () => ({
  getPdfUrl: (fileName: string) => `/resources/documents/${fileName}`,
}));

jest.mock("@/utils/useIsMobile", () => ({
  useIsMobile: jest.fn(() => false),
}));

jest.mock("@/components/FormComponent", () => ({
  __esModule: true,
  default: ({ data }: any) => (
    <div data-testid="formcomponent">{JSON.stringify(data)}</div>
  ),
}));

jest.mock("@/components/CardLinks", () => ({
  __esModule: true,
  default: ({ linkSection }: any) => (
    <div data-testid="card-links">links:{linkSection?.length ?? 0}</div>
  ),
}));

jest.mock("@contentful/rich-text-react-renderer", () => ({
  documentToReactComponents: (value: any, options?: any) => {
    if (value?.nodeType === "document" && options?.renderNode) {
      return (
        <>
          {value.content?.map((node: any, idx: number) => {
            const renderer = options.renderNode?.[node.nodeType];
            if (!renderer) return null;
            const children =
              node.content?.map((child: any) => child.value ?? null) ?? null;
            return <React.Fragment key={idx}>{renderer(node, children)}</React.Fragment>;
          })}
        </>
      );
    }
    const mode = value?.__mode;
    if (!options?.renderNode) return <span>plain</span>;

    if (mode === "paragraph-inline-pdf") {
      return options.renderNode[BLOCKS.PARAGRAPH](
        {
          content: [
            {
              nodeType: INLINES.EMBEDDED_ENTRY,
              data: {
                target: {
                  sys: { contentType: { sys: { id: "link" } } },
                  fields: {
                    title: "Policy PDF",
                    isInternal: false,
                    files: {
                      fields: {
                        file: {
                          fileName: "policy.pdf",
                          url: "//cdn.example.com/policy.pdf",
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
                        file: { url: "//cdn.example.com/pdf-icon.png" },
                      },
                    },
                  },
                },
              },
            },
          ],
        },
        "children",
      );
    }

    if (mode === "embedded-inline-link") {
      return options.renderNode[INLINES.EMBEDDED_ENTRY]({
        data: {
          target: {
            sys: { contentType: { sys: { id: "link" } } },
            fields: {
              title: "Inline Link",
              isInternal: true,
              files: {
                fields: {
                  file: {
                    fileName: "inline.pdf",
                    url: "//cdn.example.com/inline.pdf",
                  },
                },
              },
              icon: {
                fields: {
                  title: "PDF",
                  file: { url: "//cdn.example.com/inline-icon.png" },
                },
              },
            },
          },
        },
      });
    }

    if (mode === "embedded-block-cards") {
      const embeddedBlock = options.renderNode[BLOCKS.EMBEDDED_ENTRY];
      if (!embeddedBlock) return <span>no-block-renderer</span>;
      return embeddedBlock({
        data: {
          target: {
            sys: { contentType: { sys: { id: "cards" } } },
            fields: {
              cards: [
                {
                  sys: { id: "embedded-card-1" },
                  fields: {
                    title: "Embedded Card",
                    content: {
                      content: [
                        {
                          nodeType: BLOCKS.PARAGRAPH,
                          content: [{ nodeType: "text", value: "Card body" }],
                        },
                      ],
                    },
                    icon: {
                      fields: {
                        title: "Card Icon",
                        file: { url: "//cdn.example.com/card-icon.png" },
                      },
                    },
                  },
                },
              ],
            },
          },
        },
      });
    }

    if (mode === "embedded-entry-cards-inline") {
      const embeddedBlock = options.renderNode[BLOCKS.EMBEDDED_ENTRY];
      if (!embeddedBlock) return <span>no-block-renderer</span>;
      return embeddedBlock({
        data: {
          target: {
            sys: { contentType: { sys: { id: "cards" } } },
            fields: {
              cards: [
                {
                  sys: { id: "inline-card-1" },
                  fields: {
                    title: "Card Title",
                    content: {
                      nodeType: "document",
                      content: [
                        {
                          nodeType: BLOCKS.PARAGRAPH,
                          content: [
                            {
                              nodeType: INLINES.EMBEDDED_ENTRY,
                              data: {
                                target: {
                                  sys: {
                                    contentType: { sys: { id: "iconText" } },
                                  },
                                  fields: {
                                    icon: {
                                      fields: {
                                        title: "Card Icon",
                                        file: {
                                          url:
                                            "//cdn.example.com/card-icon.png",
                                        },
                                      },
                                    },
                                  },
                                },
                              },
                            },
                            { nodeType: "text", value: "Card Title" },
                          ],
                        },
                        {
                          nodeType: BLOCKS.PARAGRAPH,
                          content: [{ nodeType: "text", value: "Body text" }],
                        },
                      ],
                    },
                  },
                },
              ],
            },
          },
        },
      });
    }

    if (mode === "embedded-block-link") {
      const embeddedBlock = options.renderNode[BLOCKS.EMBEDDED_ENTRY];
      if (!embeddedBlock) return <span>no-block-renderer</span>;
      return embeddedBlock({
        data: {
          target: {
            sys: { contentType: { sys: { id: "link" } } },
            fields: {
              title: "Block PDF",
              isInternal: false,
              icon: {
                fields: {
                  title: "PDF",
                  file: { url: "//cdn.example.com/block-icon.png" },
                },
              },
              files: {
                fields: {
                  file: {
                    fileName: "block.pdf",
                    url: "//cdn.example.com/block.pdf",
                  },
                },
              },
            },
          },
        },
      });
    }

    if (mode === "inline-icon-mobile-aware") {
      return options.renderNode[INLINES.EMBEDDED_ENTRY]({
        data: {
          target: {
            fields: {
              icon: {
                fields: {
                  title: "Decorative",
                  file: { url: "//cdn.example.com/decorative.png" },
                },
              },
            },
          },
        },
      });
    }

    if (mode === "mark-bold") {
      const markRenderer = options.renderMark?.[MARKS.BOLD];
      return markRenderer ? markRenderer("Bold text") : <b>Bold text</b>;
    }

    if (mode === "plain-paragraph") {
      return options.renderNode[BLOCKS.PARAGRAPH](
        { data: {} },
        "Paragraph content",
      );
    }

    if (mode === "inline-embedded-link") {
      return options.renderNode[BLOCKS.PARAGRAPH](
        {
          nodeType: BLOCKS.PARAGRAPH,
          content: [
            {
              nodeType: INLINES.EMBEDDED_ENTRY,
              data: {
                target: {
                  sys: { contentType: { sys: { id: "link" } } },
                  fields: {
                    title: "Inline PDF",
                    isInternal: true,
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
                        file: { url: "//cdn.example.com/pdf-icon.png" },
                      },
                    },
                  },
                },
              },
            },
          ],
        },
        null,
      );
    }

    if (mode === "embedded-entry-link") {
      return options.renderNode[INLINES.EMBEDDED_ENTRY]({
        data: {
          target: {
            sys: { contentType: { sys: { id: "link" } } },
            fields: {
              title: "Entry PDF",
              isInternal: false,
              files: {
                fields: {
                  file: {
                    fileName: "entry.pdf",
                    url: "//cdn.example.com/entry.pdf",
                  },
                },
              },
              icon: {
                fields: {
                  title: "PDF",
                  file: { url: "//cdn.example.com/entry-icon.png" },
                },
              },
            },
          },
        },
      });
    }

    return <span>rich</span>;
  },
}));

const baseData: any = {
  title: "Dynamic Form",
  subTitle: { __mode: "mark-bold" },
  description: { __mode: "paragraph-inline-pdf" },
  primaryContent: { __mode: "inline-icon-mobile-aware" },
  secondaryContent: { __mode: "plain-paragraph" },
  sections: [{ fields: { title: "Section 1" } }],
  cards: [
    {
      sys: { id: "main-card-1" },
      fields: {
        title: "Main Card",
        content: { __mode: "embedded-inline-link" },
        linkSection: [{ fields: { links: [] } }],
      },
    },
  ],
  theme: [
    {
      fields: {
        dynamicStyles: {
          position: UITexts.top,
          cardBorder: "true",
          background: "false",
          cardShadow: "true",
          column: "true",
        },
      },
    },
  ],
};

describe("DynamicForm component", () => {
  it("returns empty container when sections are missing", () => {
    const { container } = render(
      <DynamicFormComponent data={{ sections: [] } as any} />,
    );
    expect(container.querySelector("div")).toBeInTheDocument();
  });

  it("renders top cards, form section and rich-content branches", () => {
    render(<DynamicFormComponent data={baseData} />);

    expect(screen.getByText("Dynamic Form")).toBeInTheDocument();
    expect(screen.getByText("Main Card")).toBeInTheDocument();
    expect(screen.getByTestId("card-links")).toBeInTheDocument();
    expect(screen.getByTestId("formcomponent")).toBeInTheDocument();
    expect(screen.getByText("Policy PDF")).toBeInTheDocument();
  });

  it("renders bottom content card when card position is not top", () => {
    render(
      <DynamicFormComponent
        data={{
          ...baseData,
          description: { __mode: "embedded-block-link" },
          theme: [
            {
              fields: {
                dynamicStyles: {
                  position: "bottom",
                  cardBorder: "false",
                  background: "true",
                  cardShadow: "false",
                  column: "false",
                },
              },
            },
          ],
        }}
      />,
    );

    expect(screen.getByText("Block PDF")).toBeInTheDocument();
  });

  it("covers embedded block cards branch via description rich text options", () => {
    render(
      <DynamicFormComponent
        data={{
          ...baseData,
          description: { __mode: "embedded-block-cards" },
        }}
      />,
    );
    expect(screen.getByText("Embedded Card")).toBeInTheDocument();
  });

  it("renders inline embedded link content with icons and pdf link", () => {
    render(
      <DynamicFormComponent
        data={{
          ...baseData,
          description: { __mode: "inline-embedded-link" },
        }}
      />,
    );

    const link = screen.getByText("Inline PDF").closest("a");
    expect(link).toHaveAttribute("href", "/resources/documents/inline.pdf");
  });

  it("renders embedded entry link using description options", () => {
    render(
      <DynamicFormComponent
        data={{
          ...baseData,
          description: { __mode: "embedded-entry-link" },
        }}
      />,
    );

    const link = screen.getByText("Entry PDF").closest("a");
    expect(link).toHaveAttribute("href", "/resources/documents/entry.pdf");
  });

  it("extracts inline icon and trims duplicate title from card content", () => {
    render(
      <DynamicFormComponent
        data={{
          ...baseData,
          description: { __mode: "embedded-entry-cards-inline" },
        }}
      />,
    );

    expect(screen.getAllByText("Card Title").length).toBeGreaterThan(0);
    expect(screen.getByText("Body text")).toBeInTheDocument();
    expect(screen.getByAltText("Card Icon")).toBeInTheDocument();
  });
});
