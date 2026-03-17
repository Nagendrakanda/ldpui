import React from "react";
import { render, screen } from "@testing-library/react";
import { BLOCKS, INLINES } from "@contentful/rich-text-types";
import SecureDocumentContent from "@/layouts/provider/SecureDocumentContent";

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

jest.mock("next/navigation", () => ({
  usePathname: () => "/provider/dashboard",
}));

jest.mock("@/utils/commonHelper", () => ({
  getSafeImageSrc: (url: string) =>
    url?.startsWith("//") ? `https:${url}` : (url ?? ""),
}));

jest.mock("@/utils/getPdfUrl", () => ({
  getPdfUrl: (fileName: string) => `/resources/documents/${fileName}`,
}));

jest.mock("@contentful/rich-text-react-renderer", () => ({
  documentToReactComponents: (_doc: any, options?: any) => {
    const nodes = _doc?.nodes ?? [];
    if (!options?.renderNode) return <div />;

    return (
      <div>
        {nodes.map((node: any, index: number) => {
          if (node.kind === "hyperlink") {
            return (
              <React.Fragment key={`h-${index}`}>
                {options.renderNode[INLINES.HYPERLINK](
                  { data: { uri: node.uri } },
                  node.text,
                )}
              </React.Fragment>
            );
          }
          if (node.kind === "embedded-entry") {
            return (
              <React.Fragment key={`e-${index}`}>
                {options.renderNode[INLINES.EMBEDDED_ENTRY]({
                  data: { target: node.target },
                })}
              </React.Fragment>
            );
          }
          if (node.kind === "asset-link") {
            return (
              <React.Fragment key={`a-${index}`}>
                {options.renderNode[INLINES.ASSET_HYPERLINK](
                  { data: { target: node.target } },
                  node.text,
                )}
              </React.Fragment>
            );
          }
          if (node.kind === "block-paragraph") {
            return (
              <React.Fragment key={`p-${index}`}>
                {options.renderNode[BLOCKS.PARAGRAPH]({ data: {} }, node.text)}
              </React.Fragment>
            );
          }
          return null;
        })}
      </div>
    );
  },
}));

const buttonTarget = {
  fields: {
    title: "Open Form",
    link: [{ fields: { url: "/secured-documents/form", isInternal: true } }],
  },
};

const iconTarget = {
  fields: {
    icon: {
      fields: {
        title: "Secure Icon",
        file: { url: "//cdn.example.com/secure-icon.png" },
      },
    },
  },
};

const makeAssetTarget = (fileName?: string) => ({
  fields: {
    title: "Asset title",
    file: {
      fileName,
      url: `//cdn.example.com/${fileName ?? "asset.bin"}`,
    },
  },
});

describe("SecureDocumentContent", () => {
  it("renders secure/internal and external hyperlinks with correct targets", () => {
    render(
      <SecureDocumentContent
        data={{
          primaryContent: {
            nodes: [
              {
                kind: "hyperlink",
                uri: "/secured-documents/member-file",
                text: "Internal",
              },
              {
                kind: "hyperlink",
                uri: "https://example.com/public",
                text: "External",
              },
            ],
          },
        }}
      />,
    );

    const internal = screen.getByRole("link", { name: "Internal" });
    expect(internal).toHaveAttribute(
      "href",
      "/provider/secure-documents/member-file",
    );
    expect(internal).toHaveAttribute("target", "_self");

    const external = screen.getByRole("link", { name: "External" });
    expect(external).toHaveAttribute("href", "https://example.com/public");
    expect(external).toHaveAttribute("target", "_blank");
    expect(external).toHaveAttribute("rel", "noopener noreferrer");
  });

  it("renders embedded button link and icon fallback", () => {
    render(
      <SecureDocumentContent
        data={{
          primaryContent: {
            nodes: [
              { kind: "embedded-entry", target: buttonTarget },
              { kind: "embedded-entry", target: iconTarget },
            ],
          },
        }}
      />,
    );

    const button = screen.getByRole("link", { name: "Open Form" });
    expect(button).toHaveAttribute("href", "/provider/secure-documents/form");
    expect(button).toHaveAttribute("target", "_self");

    const icon = screen.getByRole("img", { name: "Secure Icon" });
    expect(icon).toHaveAttribute("src", "https://cdn.example.com/secure-icon.png");
  });

  it("renders asset hyperlinks for pdf in new tab and ppt in same tab", () => {
    render(
      <SecureDocumentContent
        data={{
          primaryContent: {
            nodes: [
              {
                kind: "asset-link",
                target: makeAssetTarget("guide.pdf"),
                text: "Guide PDF",
              },
              {
                kind: "asset-link",
                target: makeAssetTarget("slides.pptx"),
                text: "Slides PPTX",
              },
            ],
          },
        }}
      />,
    );

    const [pdf, ppt] = screen.getAllByRole("link", { name: "Asset title" });
    expect(pdf).toHaveAttribute("href", "/resources/documents/guide.pdf");
    expect(pdf).toHaveAttribute("target", "_blank");

    expect(ppt).toHaveAttribute("href", "/resources/documents/slides.pptx");
    expect(ppt).not.toHaveAttribute("target");
  });
});
