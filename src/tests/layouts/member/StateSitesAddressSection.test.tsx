import React from "react";
import { render, screen } from "@testing-library/react";
import { INLINES } from "@contentful/rich-text-types";
import StateSitesAddressSection from "@/layouts/member/StateSitesAddressSection";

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
    isInternal
      ? { target: "_self" }
      : { target: "_blank", rel: "noopener noreferrer" },
  isExternalLink: (url: string) => /^https?:\/\//.test(url),
}));

jest.mock("@contentful/rich-text-react-renderer", () => ({
  documentToReactComponents: (_value: any, options?: any) => {
    const url = _value?.url ?? "https://example.com/doc";
    const text = _value?.text ?? "rich";
    const hyperlink = options?.renderNode?.[INLINES.HYPERLINK];
    return hyperlink ? (
      hyperlink({ data: { uri: url } }, text)
    ) : (
      <span>{text}</span>
    );
  },
}));

describe("StateSitesAddressSection", () => {
  it("returns null when no data is provided", () => {
    const { container } = render(
      <StateSitesAddressSection data={undefined as any} />,
    );
    expect(container.firstChild).toBeNull();
  });

  it("renders full section and uses parsed background color", () => {
    const { container } = render(
      <StateSitesAddressSection
        data={
          {
            title: "Contact us",
            subTitle: { url: "/internal", text: "Sub title link" },
            description: {
              url: "https://example.com/desc",
              text: "Description link",
            },
            primaryContent: {
              url: "https://example.com/primary",
              text: "Primary link",
            },
            secondaryContent: { url: "/secondary", text: "Secondary link" },
            sectionBackgroundColor: "bg:#e6f4ff;",
          } as any
        }
      />,
    );

    expect(screen.getByText("Contact us")).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Sub title link" }),
    ).toHaveAttribute("target", "_self");
    expect(
      screen.getByRole("link", { name: "Description link" }),
    ).toHaveAttribute("target", "_blank");
    expect(
      screen.getByRole("link", { name: "Primary link" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Secondary link" }),
    ).toBeInTheDocument();

    const section = container.querySelector("#contact-us");
    expect(section).toHaveStyle({ backgroundColor: "#e6f4ff" });
  });

  it("renders with missing fields gracefully", () => {
    const { container } = render(
      <StateSitesAddressSection data={{ title: "Minimal" } as any} />,
    );
    expect(screen.getByText("Minimal")).toBeInTheDocument();
    expect(container.querySelector("#minimal")).toBeDefined();
  });

  it("renders with empty content", () => {
    const { container } = render(
      <StateSitesAddressSection
        data={
          {
            title: "Empty",
            subTitle: {},
            description: {},
            primaryContent: {},
            secondaryContent: {},
          } as any
        }
      />,
    );
    expect(screen.getByText("Empty")).toBeInTheDocument();
    expect(container.querySelector("#empty")).toBeDefined();
  });

  it("handles invalid background color string", () => {
    const { container } = render(
      <StateSitesAddressSection
        data={{ title: "Bad Color", sectionBackgroundColor: "invalid" } as any}
      />,
    );
    expect(screen.getByText("Bad Color")).toBeInTheDocument();
    const section = container.querySelector("#bad-color");
    expect(section).toBeDefined();
  });
});
