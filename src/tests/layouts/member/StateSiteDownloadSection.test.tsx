import React from "react";
import { render, screen } from "@testing-library/react";
import { INLINES } from "@contentful/rich-text-types";
import DownloadUsLayout from "@/layouts/member/StateSiteDownloadSection";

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
    const renderer = options?.renderNode?.[INLINES.HYPERLINK];
    if (!renderer) return <span>{value?.text ?? "rich"}</span>;
    return renderer(
      { data: { uri: value?.url ?? "https://example.com/info" } },
      value?.text ?? "Details",
    );
  },
}));

describe("StateSiteDownloadSection", () => {
  it("returns null when data is missing", () => {
    const { container } = render(<DownloadUsLayout data={undefined as any} />);
    expect(container.firstChild).toBeNull();
  });

  it("renders no-categories fallback when cards are empty", () => {
    render(
      <DownloadUsLayout
        data={{
          title: "Download our app",
          description: { text: "Description", url: "/desc" },
          cards: [],
        } as any}
      />,
    );

    expect(screen.getByText("Download our app")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Description" })).toBeInTheDocument();
    expect(screen.getByText("No categories available")).toBeInTheDocument();
  });

  it("renders primary/sub images and card action", () => {
    render(
      <DownloadUsLayout
        data={{
          title: "App Section",
          primaryImage: [
            {
              fields: {
                file: { url: "//cdn/qr.png" },
                description: "QR code",
              },
            },
          ],
          subImages: [
            {
              sys: { id: "store-1" },
              fields: {
                file: { url: "//cdn/store-a.png" },
                description: "App store A",
              },
            },
            {
              sys: { id: "store-2" },
              fields: {
                file: { url: "//cdn/store-b.png" },
                description: "App store B",
              },
            },
          ],
          actions: [
            { fields: { title: "Android", url: "https://play.google.com" } },
            { fields: { title: "Apple", url: "https://apple.com/app" } },
          ],
          cards: [
            {
              sys: { id: "c1" },
              fields: {
                title: "Mobile App",
                subTitle: { text: "Install now", url: "https://example.com/install" },
                icons: [
                  {
                    fields: {
                      icon: { fields: { file: { url: "//cdn/icon.png" } } },
                    },
                  },
                ],
                actions: [
                  {
                    fields: {
                      title: "Read More",
                      link: [{ fields: { url: "/mobile", isInternal: true } }],
                    },
                  },
                ],
              },
            },
          ],
        } as any}
      />,
    );

    expect(screen.getByRole("img", { name: "QR code" })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: "App store A" })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: "App store B" })).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: /Read more about Mobile App/i }),
    ).toHaveAttribute(
      "href",
      "/mobile",
    );
  });
});
