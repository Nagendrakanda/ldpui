import React from "react";
import { render, screen } from "@testing-library/react";
import { BLOCKS, INLINES } from "@contentful/rich-text-types";
import StateSitesAdditionalNoticesSection from "@/layouts/member/StateSitesAdditionalNoticesSection";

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
  getLinkTargetProps: (isInternal: boolean) =>
    isInternal ? { target: "_self" } : { target: "_blank", rel: "noopener noreferrer" },
  getSafeImageSrc: (url: string) => (url?.startsWith("//") ? `https:${url}` : url),
  isExternalLink: (url: string) => /^https?:\/\//.test(url),
}));

jest.mock("@contentful/rich-text-react-renderer", () => ({
  documentToReactComponents: (value: any, options?: any) => {
    if (!options?.renderNode) return <span>{value?.text ?? "rich"}</span>;
    if (value?.mode === "asset") {
      return options.renderNode[INLINES.ASSET_HYPERLINK](
        { data: { target: { fields: { file: { url: "//cdn/doc.pdf" } } } } },
        "Asset link",
      );
    }
    if (value?.mode === "embedded") {
      return options.renderNode[BLOCKS.EMBEDDED_ASSET]({
        data: {
          target: {
            fields: { title: "Embedded", file: { url: "//cdn/image.png" } },
          },
        },
      });
    }
    return options.renderNode[INLINES.HYPERLINK](
      { data: { uri: value?.url ?? "https://example.com" } },
      value?.text ?? "Hyperlink",
    );
  },
}));

describe("StateSitesAdditionalNoticesSection", () => {
  it("returns null when data is missing", () => {
    const { container } = render(
      <StateSitesAdditionalNoticesSection data={undefined as any} />,
    );
    expect(container.firstChild).toBeNull();
  });

  it("renders title, description, cards and actions", () => {
    render(
      <StateSitesAdditionalNoticesSection
        data={{
          title: "Additional Notices",
          description: { mode: "asset", text: "Description with asset" },
          cards: [
            {
              sys: { id: "card-1" },
              fields: {
                title: "Notice Card",
                image: [
                  {
                    fields: {
                      file: { url: "//cdn/logo.png" },
                      title: "Logo",
                    },
                  },
                ],
                actions: [
                  {
                    fields: {
                      title: "Read more",
                      slug: "notice-page",
                      isInternal: true,
                    },
                  },
                ],
              },
            },
          ],
        } as any}
      />,
    );

    expect(screen.getByText("Additional Notices")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Asset link" })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: "Notice Card" })).toBeInTheDocument();

    const button = screen.getByRole("link", { name: "Read more" });
    expect(button).toHaveAttribute("href", "/notice-page");
    expect(button).toHaveAttribute("target", "_self");
  });

  it("renders with external action url and fallback read-more text", () => {
    render(
      <StateSitesAdditionalNoticesSection
        data={{
          title: "Ext Notices",
          description: { mode: "embedded" },
          cards: [
            {
              sys: { id: "card-2" },
              fields: {
                title: "External Notice",
                actions: [
                  {
                    fields: {
                      url: "https://example.com/notice",
                      isInternal: false,
                    },
                  },
                ],
              },
            },
          ],
        } as any}
      />,
    );

    expect(screen.getByRole("img", { name: "Embedded" })).toBeInTheDocument();
    const link = screen.getByRole("link", { name: /Read more/i });
    expect(link).toHaveAttribute("href", "https://example.com/notice");
    expect(link).toHaveAttribute("target", "_blank");
  });
});
