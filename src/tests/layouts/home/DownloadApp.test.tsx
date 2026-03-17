/**
 * @jest-environment jsdom
 */

import { render, screen } from "@testing-library/react";
import DownloadApp from "@/layouts/home/DownloadApp";

// Mock rich text renderer
jest.mock("@contentful/rich-text-react-renderer", () => ({
  documentToReactComponents: jest.fn(() => <p>Rich text content</p>),
}));

// Mock next/image to avoid automatic URL rewriting
jest.mock("next/image", () => (props: any) => (
  <img alt="test-image" {...props} />
));

describe("DownloadApp Component", () => {
  const mockData = JSON.parse(
    JSON.stringify({
      title: "Try on mobile",
      content: { nodeType: "doc" },
      primaryImage: [
        {
          fields: {
            file: { url: "//images.ctf.com/mobile.png" },
          },
        },
      ],
      subImages: [
        {
          fields: {
            file: { url: "//images.ctf.com/appstore-badge.png" },
          },
        },
        {
          fields: {
            file: { url: "//images.ctf.com/playstore-badge.png" },
          },
        },
      ],
      actions: [
        {
          fields: {
            title: "App Store",
            link: [
              {
                fields: {
                  url: "https://mock-appstore-link.com",
                },
              },
            ],
          },
        },
        {
          fields: {
            title: "Google Play",
            link: [
              {
                fields: {
                  url: "https://mock-playstore-link.com",
                },
              },
            ],
          },
        },
      ],
    }),
  );

  it("should be defined", () => {
    expect(DownloadApp).toBeDefined();
  });

  it("renders without crashing", () => {
    render(<DownloadApp data={mockData} />);
    expect(screen.getByText("Try on mobile")).toBeInTheDocument();
  });

  it("renders mobile image when url exists", () => {
    render(<DownloadApp data={mockData} />);

    const image = screen.getByAltText("Mobile App");
    expect(image).toBeInTheDocument();
    expect(image).toHaveAttribute("src", "https://images.ctf.com/mobile.png");
  });

  it("renders placeholder when no mobile image url exists", () => {
    // Remove url from primaryImage
    const dataWithoutImage = {
      ...mockData,
      primaryImage: [{ fields: { file: { url: "" } } }],
    };
    const { container } = render(<DownloadApp data={dataWithoutImage} />);
    // The component does not render a placeholder, so check that no image is rendered
    const image = container.querySelector("img[alt='Mobile App']");
    expect(image).toBeNull();
  });

  it("renders rich text content", () => {
    // Add subTitle to trigger rich text rendering
    const dataWithSubTitle = { ...mockData, subTitle: { nodeType: "doc" } };
    render(<DownloadApp data={dataWithSubTitle} />);
    // The mock always returns <p>Rich text content</p>
    expect(
      screen.getByText(
        (content, element) =>
          element?.tagName === "P" && content === "Rich text content",
      ),
    ).toBeInTheDocument();
  });

  it("renders App Store button with correct title and link", () => {
    render(<DownloadApp data={mockData} />);

    const appStoreBtn = screen.getByLabelText("Download on App Store");

    expect(appStoreBtn).toBeInTheDocument();
    expect(appStoreBtn).toHaveAttribute(
      "href",
      "https://mock-appstore-link.com",
    );
  });

  it("renders Play Store button with correct title and link", () => {
    render(<DownloadApp data={mockData} />);

    const playStoreBtn = screen.getByLabelText("Download on Google Play Store");

    expect(playStoreBtn).toBeInTheDocument();
    expect(playStoreBtn).toHaveAttribute(
      "href",
      "https://mock-playstore-link.com",
    );
  });
});
