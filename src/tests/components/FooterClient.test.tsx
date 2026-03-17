import React from "react";
import { render, screen } from "@testing-library/react";
import FooterClient from "@/components/footer/FooterClient";
import { UITexts } from "@/utils/constants";

jest.mock("next/image", () => ({
  __esModule: true,
  default: ({ src, alt, ...rest }: any) => (
    <img src={src} alt={alt} {...rest} />
  ),
}));

jest.mock("@/components/common/BackToTopButton", () => ({
  __esModule: true,
  default: ({ title, iconUrl }: any) => (
    <button data-testid="back-to-top" data-icon-url={iconUrl}>
      {title}
    </button>
  ),
}));

jest.mock("@/components/footer/SocialLinks", () => ({
  __esModule: true,
  default: ({ socialLinks }: any) => (
    <div data-testid="social-links-mock">{socialLinks.length} links</div>
  ),
}));

jest.mock("@/utils/commonHelper", () => ({
  getSafeImageSrc: (url: string | undefined) =>
    url?.startsWith("//") ? `https:${url}` : url || "",
  getLinkTarget: (isInternal: boolean) =>
    isInternal ? UITexts.self : UITexts.blank,
}));

describe("FooterClient", () => {
  const makeFooterData = () =>
    ({
      fields: {
        footerImg: {
          fields: { file: { url: "//images.example.com/logo.png" } },
        },
        footerSectionLinks: [
          {
            fields: {
              title: "Section One",
              links: [
                {
                  fields: {
                    title: "About Us",
                    url: "/about",
                    isInternal: true,
                  },
                },
                {
                  fields: {
                    title: "External Link",
                    url: "https://example.com",
                    isInternal: false,
                  },
                },
              ],
            },
          },
        ],
        footerBottomLinks: [
          {
            fields: {
              title: "Privacy Policy",
              url: "/privacy",
              isInternal: true,
            },
          },
          {
            fields: {
              title: "Terms of Use",
              url: "/terms",
              isInternal: true,
            },
          },
        ],
        footerSmLink: [
          {
            fields: {
              files: {
                fields: { file: { url: "//images.example.com/facebook.svg" } },
              },
              title: "Facebook",
              tooltip: "FB",
              url: "https://facebook.com",
              isInternal: false,
            },
          },
        ],
        footerCpSection: "© 2025 Liberty Dental",
        actions: {
          fields: {
            slug: "back-to-top",
            title: "Back to top",
            icon: { fields: { file: { url: "//images.example.com/up.svg" } } },
          },
        },
      },
    }) as any;

  it("returns null when no data is provided", () => {
    const { container } = render(<FooterClient data={null as any} />);
    expect(container.firstChild).toBeNull();
  });

  it("renders logo, social links, sections, bottom links, and back-to-top on desktop", () => {
    const data = makeFooterData();

    // Simulate desktop view
    Object.defineProperty(globalThis, "innerWidth", {
      configurable: true,
      value: 1200,
    });

    const { container } = render(<FooterClient data={data} />);

    // outer footer identified via aria-label (role value is non-standard)
    const footer = screen.getByLabelText(UITexts.siteFooter);
    expect(footer.tagName.toLowerCase()).toBe("footer");

    // logo image uses transformed src and proper alt
    const logo = screen.getAllByAltText(
      UITexts.libertyDentalPlanLogo,
    )[0] as HTMLImageElement;
    expect(logo.src).toContain("https://images.example.com/logo.png");
    expect(logo.closest("footer")).toBeInTheDocument();

    // social links component invoked
    expect(screen.getAllByTestId("social-links-mock")[0]).toHaveTextContent(
      "1 links",
    );

    // desktop column section and links (multiple instances exist for desktop/mobile)
    expect(screen.getAllByText("Section One").length).toBeGreaterThan(0);
    const aboutLink = screen.getAllByText("About Us")[0];
    expect(aboutLink).toHaveAttribute("href", "/about");
    expect(aboutLink).toHaveAttribute("target", UITexts.self);

    const external = screen.getAllByText("External Link")[0];
    expect(external).toHaveAttribute("href", "https://example.com");
    expect(external).toHaveAttribute("target", UITexts.blank);

    // back-to-top rendered with icon url passed
    const backToTop = screen.getAllByTestId("back-to-top")[0];
    expect(backToTop).toHaveTextContent("Back to top");
    expect(backToTop.dataset.iconUrl).toContain("//images.example.com/up.svg");

    // desktop bottom links and copyright
    expect(screen.getAllByText("© 2025 Liberty Dental")[0]).toBeInTheDocument();
    expect(screen.getAllByText("Privacy Policy")[0]).toHaveAttribute(
      "href",
      "/privacy",
    );
    expect(screen.getAllByText("Terms of Use")[0]).toHaveAttribute(
      "href",
      "/terms",
    );

    // ensure mobile-only container still exists but is hidden via classes
    expect(container.querySelector(".d-lg-none")).toBeInTheDocument();
  });

  it("renders mobile layout with logo, back-to-top when present, social links, sections, and bottom links", () => {
    const data = makeFooterData();

    // simulate mobile by using small width (class control is via bootstrap d-lg-none / d-none d-lg-flex)
    Object.defineProperty(globalThis, "innerWidth", {
      configurable: true,
      value: 375,
    });

    const { container } = render(<FooterClient data={data} />);

    // mobile logo and back-to-top exist
    const logos = screen.getAllByAltText(UITexts.libertyDentalPlanLogo);
    expect(logos.length).toBeGreaterThan(0);

    const backToTops = screen.getAllByTestId("back-to-top");
    expect(backToTops.length).toBeGreaterThan(0);

    // mobile social links wrapper
    expect(screen.getAllByTestId("social-links-mock")[0]).toBeInTheDocument();

    // mobile column section titles and links (title rendered in desktop and mobile blocks)
    expect(screen.getAllByText("Section One").length).toBeGreaterThan(0);
    expect(screen.getAllByText("About Us")[0]).toBeInTheDocument();

    // mobile bottom links list (inside .d-lg-none section)
    const mobileList = container.querySelector(
      ".d-lg-none.mt-4 ul, .d-lg-none ul",
    );
    expect(mobileList).not.toBeNull();
    expect(screen.getAllByText("Privacy Policy")[0]).toBeInTheDocument();
  });

  it("renders without back-to-top when actions are missing", () => {
    const data = makeFooterData();
    // remove actions field
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { actions, ...restFields } = data.fields;
    const modified = { fields: restFields } as any;

    render(<FooterClient data={modified} />);

    expect(screen.queryByTestId("back-to-top")).toBeNull();
  });
});
