import React from "react";
import { render, screen } from "@testing-library/react";
import Certificates from "@/layouts/common/Certificates";
import { UITexts } from "@/utils/constants";

jest.mock("next/image", () => ({
  __esModule: true,
  default: ({ src, alt, ...rest }: any) => {
    let fixedSrc = src;
    if (typeof src === "string" && src.startsWith("//")) {
      fixedSrc = `https:${src}`;
    }
    return <img src={fixedSrc} alt={alt} {...rest} />;
  },
}));

jest.mock("@/utils/commonHelper", () => ({
  getSafeImageSrc: (url: string) => {
    if (typeof url === "string" && url.startsWith("//")) return `https:${url}`;
    return url;
  },
}));

jest.mock("@contentful/rich-text-react-renderer", () => ({
  documentToReactComponents: (node: any) => {
    // simple deterministic rendering for tests
    return <span data-testid="rich">{JSON.stringify(node)}</span>;
  },
}));

describe("Certificates layout", () => {
  const baseData = {
    title: "Our Certificates",
    primaryImage: [
      {
        fields: {
          title: "Certificate 1",
          file: { url: "//images.example.com/cert1.jpg" },
        },
      },
      {
        fields: {
          title: "Certificate 2",
          file: { url: "https://images.example.com/cert2.jpg" },
        },
      },
    ],
  };

  afterEach(() => {
    jest.clearAllMocks();
  });

  it("renders section and heading with aria-labelledby and id from constants", () => {
    const { container } = render(<Certificates data={baseData} />);
    const section = container.querySelector("section");
    expect(section).toBeInTheDocument();
    expect(section).toHaveAttribute(
      "aria-labelledby",
      UITexts.certificatesHeading,
    );

    const heading = container.querySelector("h2");
    expect(heading).toBeInTheDocument();
    expect(heading).toHaveAttribute("id", UITexts.certificatesHeading);
    expect(screen.getByText(/Our Certificates/)).toBeInTheDocument();
  });

  it("renders images with transformed protocol-less URL and absolute URL", () => {
    render(<Certificates data={baseData} />);

    const img1 = screen.getByAltText("Our Certificates certificate - 0");
    const img2 = screen.getByAltText("Our Certificates certificate - 1");

    expect(img1.getAttribute("src")).toBe(
      "https://images.example.com/cert1.jpg",
    );
    expect(img2.getAttribute("src")).toBe(
      "https://images.example.com/cert2.jpg",
    );

    expect(img1.closest(".certificate-img")).toBeInTheDocument();
  });

  it("applies text-primary class when dynamicStyles.headerText is foundation-blue", () => {
    const data = {
      ...baseData,
      theme: [{ fields: { dynamicStyles: { headerText: "foundation-blue" } } }],
    };
    const { container } = render(<Certificates data={data} />);
    const heading = container.querySelector("h2");
    expect(heading).toHaveClass("text-primary");
  });

  it("applies text-body class when dynamicStyles.headerText is not foundation-blue", () => {
    const data = {
      ...baseData,
      theme: [{ fields: { dynamicStyles: { headerText: "other" } } }],
    };
    const { container } = render(<Certificates data={data} />);
    const heading = container.querySelector("h2");
    expect(heading).toHaveClass("text-heading-primary");
  });

  it("renders cards section when cards provided and converts rich text", () => {
    const cardsData = {
      ...baseData,
      cards: [
        { fields: { title: "Card A", subTitle: { node: "one" } } },
        { fields: { title: "Card B", subTitle: { node: "two" } } },
      ],
    };
    const modified = JSON.parse(JSON.stringify(cardsData));
    render(<Certificates data={modified} />);

    expect(screen.getByText("Card A")).toBeInTheDocument();
    expect(screen.getByText("Card B")).toBeInTheDocument();

    // documentToReactComponents mocked to render JSON, so check presence
    const richNodes = screen.getAllByTestId("rich");
    expect(richNodes.length).toBe(2);
    expect(richNodes[0].textContent).toContain("one");
  });

  it("handles missing title (renders empty heading content but element exists)", () => {
    const data = { ...baseData, title: null };
    const modified = JSON.parse(JSON.stringify(data));
    render(<Certificates data={modified} />);
    const heading = screen.getByRole("heading", { level: 2 });
    expect(heading).toBeInTheDocument();
    // when title is null, textContent is empty string
    expect(heading.textContent).toBe("");
  });

  it("handles empty images array but still renders cards when present", () => {
    const data = {
      ...baseData,
      primaryImage: [],
      cards: [{ fields: { title: "Only Card" } }],
    };
    render(<Certificates data={data} />);
    expect(screen.queryByAltText(/Certificate/)).toBeNull();
    expect(screen.getByText("Only Card")).toBeInTheDocument();
  });
});
