import React from "react";
import { render, screen } from "@testing-library/react";
import RenderActionButton from "@/layouts/provider/RenderActionButton";
import { getLinkTarget } from "@/utils/commonHelper";
import { UITexts } from "@/utils/constants";

jest.mock("next/link", () => {
  return ({ href, children, target, rel, className }: any) => (
    <a href={href} target={target} rel={rel} className={className}>
      {children}
    </a>
  );
});

jest.mock("@contentful/rich-text-react-renderer", () => ({
  documentToReactComponents: (node: any) => (
    <span data-testid="rich-text">
      {typeof node === "string" ? node : "rich"}
    </span>
  ),
}));

jest.mock("@/utils/commonHelper", () => ({
  getLinkTarget: jest.fn((isInternal?: boolean) =>
    isInternal ? "_self" : "_blank",
  ),
}));

const makeAction = (fields: any) => ({ fields });

describe("RenderActionButton", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("renders title, description, and internal link using getLinkTarget", () => {
    const data: any = {
      title: "Get Started",
      description: "Some description",
      actions: [
        makeAction({
          slug: "internal-action",
          title: "Internal Link",
          link: [
            {
              fields: {
                url: "/internal-path",
                isInternal: true,
              },
            },
          ],
        }),
      ],
    };

    const getLinkTargetMock = getLinkTarget as jest.Mock;

    render(<RenderActionButton data={data} />);

    expect(screen.getByText("Get Started")).toBeInTheDocument();
    expect(screen.getByTestId("rich-text")).toBeInTheDocument();

    const link = screen.getByRole("link", { name: "Internal Link" });
    expect(link).toHaveAttribute("href", "/internal-path");
    expect(getLinkTargetMock).toHaveBeenCalledWith(true);
    expect(link).toHaveAttribute("target", "_self");
    expect(link).not.toHaveAttribute("rel");
  });

  it("uses url field when link array is missing and sets external rel", () => {
    const data: any = {
      title: "External CTA",
      actions: [
        makeAction({
          slug: "external-action",
          title: "External Link",
          url: "https://example.com",
        }),
      ],
    };

    render(<RenderActionButton data={data} />);

    const link = screen.getByRole("link", { name: "External Link" });
    expect(link).toHaveAttribute("href", "https://example.com");
    expect(link).toHaveAttribute("target", "_blank");
    expect(link).toHaveAttribute("rel", UITexts.noopenerNoreferrer);
  });

  it("falls back to # when no url is provided and handles missing title/description/actions", () => {
    const data: any = {
      actions: [
        makeAction({
          slug: "fallback-action",
          title: "Fallback Link",
        }),
      ],
    };

    render(<RenderActionButton data={data} />);

    // No title or description rendered
    expect(screen.queryByTestId("rich-text")).toBeNull();

    const link = screen.getByRole("link", { name: "Fallback Link" });
    expect(link).toHaveAttribute("href", "#");
  });

  it("renders nothing when actions are missing", () => {
    const data: any = {
      title: "No Actions",
      description: "Description only",
    };

    render(<RenderActionButton data={data} />);

    expect(screen.getByText("No Actions")).toBeInTheDocument();
    expect(screen.getByTestId("rich-text")).toBeInTheDocument();
    expect(screen.queryByRole("link")).toBeNull();
  });
});
