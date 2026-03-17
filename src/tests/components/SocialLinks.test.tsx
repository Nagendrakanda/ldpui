/* eslint-disable @typescript-eslint/no-explicit-any */
import { render, screen } from "@testing-library/react";
import SocialLinks from "@/components/footer/SocialLinks";

jest.mock("@fortawesome/react-fontawesome", () => ({
  FontAwesomeIcon: ({ icon }: any) => <span data-icon={icon} />,
}));

describe("SocialLinks Component", () => {
  const mockSocialLinks = [
    {
      href: "https://facebook.com/libertydental",
      label: "Follow us on Facebook",
      title: "Facebook",
      isInternal: false,
      icon: {
        url: "//images.example.com/facebook.svg",
      },
    },
    {
      href: "https://twitter.com/libertydental",
      label: "Follow us on Twitter",
      title: "Twitter",
      isInternal: false,
      icon: {
        url: "//images.example.com/twitter.svg",
      },
    },
    {
      href: "/newsletter",
      label: "Subscribe to newsletter",
      title: "Newsletter",
      isInternal: true,
      icon: {
        url: "//images.example.com/newsletter.svg",
      },
    },
  ];

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("should render social links container", () => {
    render(<SocialLinks socialLinks={mockSocialLinks} />);
    const container = screen.getByRole("link", { name: /Facebook/ });
    expect(container).toBeInTheDocument();
  });

  it("should render all social links", () => {
    render(<SocialLinks socialLinks={mockSocialLinks} />);
    expect(
      screen.getByRole("link", { name: /Follow us on Facebook/ }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: /Follow us on Twitter/ }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: /Subscribe to newsletter/ }),
    ).toBeInTheDocument();
  });

  it("should open external links in new tab", () => {
    render(<SocialLinks socialLinks={mockSocialLinks} />);
    const fbLink = screen.getByRole("link", {
      name: /Follow us on Facebook/,
    });
    expect(fbLink).toHaveAttribute("target", "_blank");
    expect(fbLink).toHaveAttribute("rel", "noopener noreferrer");
  });

  it("should open internal links in same tab", () => {
    render(<SocialLinks socialLinks={mockSocialLinks} />);
    const newsletterLink = screen.getByRole("link", {
      name: /Subscribe to newsletter/,
    });
    expect(newsletterLink).toHaveAttribute("target", "_self");
  });

  it("should have correct href attributes", () => {
    render(<SocialLinks socialLinks={mockSocialLinks} />);
    const fbLink = screen.getByRole("link", {
      name: /Follow us on Facebook/,
    });
    expect(fbLink).toHaveAttribute(
      "href",
      "https://facebook.com/libertydental",
    );
  });

  it("should have aria-label for accessibility", () => {
    render(<SocialLinks socialLinks={mockSocialLinks} />);
    const fbLink = screen.getByRole("link", {
      name: /Follow us on Facebook/,
    });
    expect(fbLink).toHaveAttribute("aria-label", "Follow us on Facebook");
  });

  it("should render empty list when no social links provided", () => {
    const { container } = render(<SocialLinks socialLinks={[]} />);
    const links = container.querySelectorAll("a");
    expect(links.length).toBe(0);
  });

  it("should have tooltip attributes", () => {
    render(<SocialLinks socialLinks={mockSocialLinks} />);
    const fbLink = screen.getByRole("link", {
      name: /Follow us on Facebook/,
    });
    expect(fbLink).toHaveAttribute("data-bs-toggle", "tooltip");
    expect(fbLink).toHaveAttribute("data-bs-placement", "bottom");
  });

  it("should have tooltip title from data", () => {
    render(<SocialLinks socialLinks={mockSocialLinks} />);
    const fbLink = screen.getByRole("link", {
      name: /Follow us on Facebook/,
    });
    expect(fbLink).toHaveAttribute("data-bs-title", "Follow us on Facebook");
  });

  it("should use fallback tooltip title when title is missing", () => {
    const linkNoTitle = {
      href: "https://instagram.com/libertydental",
      label: "Follow us on Instagram",
      isInternal: false,
      icon: {
        url: "//images.example.com/instagram.svg",
      },
    };
    render(<SocialLinks socialLinks={[linkNoTitle]} />);
    const link = screen.getByRole("link", {
      name: /Follow us on Instagram/,
    });
    expect(link).toHaveAttribute("data-bs-title", "Follow us on Instagram");
  });

  it("should apply button styling classes", () => {
    render(<SocialLinks socialLinks={mockSocialLinks} />);
    const fbLink = screen.getByRole("link", {
      name: /Follow us on Facebook/,
    });
    expect(fbLink).toHaveClass("btn");
    expect(fbLink).toHaveClass("d-flex");
    expect(fbLink).toHaveClass("align-items-center");
    expect(fbLink).toHaveClass("justify-content-center");
    expect(fbLink).toHaveClass("back-to-top-btn");
  });
});
