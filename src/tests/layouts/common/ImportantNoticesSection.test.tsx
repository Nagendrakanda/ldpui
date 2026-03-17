import React from "react";
import { render, screen } from "@testing-library/react";
import ImportantNoticesSection from "@/layouts/common/ImportantNoticesSection";

jest.mock("next/link", () => ({
  __esModule: true,
  default: ({ href, children, ...rest }: any) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));

jest.mock("@fortawesome/react-fontawesome", () => ({
  FontAwesomeIcon: () => <span data-testid="fa-icon" />,
}));

jest.mock("@/utils/commonHelper", () => ({
  getLinkTargetProps: (isInternal?: boolean) =>
    isInternal ? { target: "_self" } : { target: "_blank", rel: "noopener noreferrer" },
  isExternalLink: (url?: string) => /^https?:\/\//.test(url ?? ""),
}));

describe("ImportantNoticesSection", () => {
  it("returns null when no data is provided", () => {
    const { container } = render(<ImportantNoticesSection data={undefined} />);
    expect(container.firstChild).toBeNull();
  });

  it("renders title without link when no primary link exists", () => {
    render(<ImportantNoticesSection data={{ title: "Important Notice" }} />);
    expect(screen.getByText("Important Notice")).toBeInTheDocument();
    expect(screen.queryByRole("link")).toBeNull();
  });

  it("renders primary link from links array and normalizes href", () => {
    render(
      <ImportantNoticesSection
        data={{
          title: "Notice",
          links: [
            {
              fields: {
                title: "Read more",
                url: "about/notice",
                isInternal: true,
              },
            },
          ],
        }}
      />,
    );

    const link = screen.getByRole("link", { name: "Read more" });
    expect(link).toHaveAttribute("href", "/about/notice");
    expect(link).toHaveAttribute("target", "_self");
  });

  it("falls back to action link when links are missing", () => {
    render(
      <ImportantNoticesSection
        data={{
          title: "Notice",
          actions: [
            {
              fields: {
                title: "Action Link",
                url: "https://example.com",
                isInternal: false,
              },
            },
          ],
        }}
      />,
    );

    const link = screen.getByRole("link", { name: "Action Link" });
    expect(link).toHaveAttribute("href", "https://example.com");
    expect(link).toHaveAttribute("target", "_blank");
  });

  it("uses nested card action link when present", () => {
    render(
      <ImportantNoticesSection
        data={{
          cards: [
            {
              fields: {
                actions: [
                  {
                    fields: {
                      title: "Nested Link",
                      link: [{ fields: { title: "Nested Link", url: "/nested" } }],
                    },
                  },
                ],
              },
            },
          ],
        }}
      />,
    );

    const link = screen.getByRole("link", { name: "Nested Link" });
    expect(link).toHaveAttribute("href", "/nested");
  });
});
