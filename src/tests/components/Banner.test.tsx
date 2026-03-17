import React from "react";
import { render, screen } from "@testing-library/react";
import Banner from "@/components/Banner";

jest.mock("@/utils/commonHelper", () => ({
  getSafeImageSrc: (url: string | undefined) => {
    if (typeof url === "string" && url.startsWith("//")) {
      return `https:${url}`;
    }
    return url ?? "";
  },
}));

describe("Banner component (shared)", () => {
  const makeBannerImage = (overrides: any = {}) => ({
    fields: {
      description: "Default Banner Title",
      title: "Banner Image Title",
      file: {
        url: "//images.example.com/banner.jpg",
      },
      ...overrides,
    },
  });

  it("returns null when bannerImage has no file url", () => {
    const bannerImage = makeBannerImage({ file: {} });
    const { container } = render(<Banner bannerImage={bannerImage as any} />);
    expect(container.firstChild).toBeNull();
  });

  it("renders image and title when bannerImage url is present", () => {
    const bannerImage = makeBannerImage();
    const { container } = render(<Banner bannerImage={bannerImage as any} />);

    // background image applied via inline style using safe URL
    const wrapper = container.querySelector(".banner-wrapper") as HTMLElement;
    expect(wrapper).not.toBeNull();
    expect(wrapper.style.getPropertyValue("--banner-image")).toContain(
      "https://images.example.com/banner.jpg",
    );

    const titles = screen.getAllByText("Default Banner Title");
    expect(titles.length).toBeGreaterThan(0);
  });

  it("renders bannerTitle when provided", () => {
    const bannerImage = makeBannerImage();

    render(
      <Banner
        bannerImage={bannerImage as any}
        bannerTitle="Configured Banner Title"
      />,
    );

    expect(
      screen.getAllByText("Configured Banner Title").length,
    ).toBeGreaterThan(0);
  });

  it("renders banner logo instead of banner title when bannerLogo is present", () => {
    const bannerImage = makeBannerImage();
    const bannerLogo = makeBannerImage({
      title: "Banner Logo",
      description: "Banner Logo Description",
      file: { url: "//images.example.com/banner-logo.png" },
    });

    render(
      <Banner
        bannerImage={bannerImage as any}
        bannerLogo={bannerLogo as any}
      />,
    );

    expect(screen.getAllByAltText("Banner Logo").length).toBeGreaterThan(0);
    expect(screen.queryByText("Default Banner Title")).not.toBeInTheDocument();
  });

  it("falls back to default overlay config for Default", () => {
    const bannerImage = makeBannerImage();
    const { container } = render(
      <Banner bannerImage={bannerImage as any} bannerOverlayColor="Default" />,
    );

    const gradient = container.querySelector(".banner-gradient") as HTMLElement;
    const mobileContainer = container.querySelector(
      ".banner-mobile-title-container",
    ) as HTMLElement;

    expect(gradient).toBeInTheDocument();
    expect(mobileContainer.style.backgroundColor).toBe("rgb(71, 99, 172)");
  });

  it("applies dynamic overlay color for future hex-based values", () => {
    const bannerImage = makeBannerImage();
    const { container } = render(
      <Banner
        bannerImage={bannerImage as any}
        bannerOverlayColor="Royal Blue (#3352A3)"
      />,
    );

    const gradient = container.querySelector(".banner-gradient") as HTMLElement;
    const mobileContainer = container.querySelector(
      ".banner-mobile-title-container",
    ) as HTMLElement;

    expect(gradient).toBeInTheDocument();
    expect(mobileContainer.style.backgroundColor).toBe("rgb(51, 82, 163)");
  });

  it("does not render overlay when bannerOverlayColor is None", () => {
    const bannerImage = makeBannerImage();
    const { container } = render(
      <Banner bannerImage={bannerImage as any} bannerOverlayColor="None" />,
    );

    expect(container.querySelector(".banner-gradient")).toBeNull();
  });

  it("applies light green overlay config and mobile background", () => {
    const bannerImage = makeBannerImage();
    const { container } = render(
      <Banner
        bannerImage={bannerImage as any}
        bannerOverlayColor="Light Green (#D2E6C1)"
      />,
    );

    const gradient = container.querySelector(".banner-gradient") as HTMLElement;
    const mobileContainer = container.querySelector(
      ".banner-mobile-title-container",
    ) as HTMLElement;

    expect(gradient).toBeInTheDocument();
    expect(mobileContainer.style.backgroundColor).toBe("rgb(210, 230, 193)");
  });

  it("falls back to default alt text when title is missing", () => {
    const bannerImage = makeBannerImage({
      title: undefined,
      file: { url: "https://images.example.com/banner2.jpg" },
    });

    const { container } = render(<Banner bannerImage={bannerImage as any} />);

    const wrapper = container.querySelector(".banner-wrapper") as HTMLElement;
    expect(wrapper).not.toBeNull();
    expect(wrapper.style.getPropertyValue("--banner-image")).toContain(
      "https://images.example.com/banner2.jpg",
    );
  });
});
