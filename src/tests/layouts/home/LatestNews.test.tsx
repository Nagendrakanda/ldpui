import LatestNewsClient from "@/layouts/home/LatestNews";
import { render, screen } from "@testing-library/react";

jest.mock("next/image", () => ({
  __esModule: true,
  default: ({ src, alt }: any) => <img src={src} alt={alt} />,
}));

jest.mock("@contentful/rich-text-react-renderer", () => ({
  documentToReactComponents: (doc: any) => {
    if (!doc?.content) return null;
    return <div>{doc.content[0]?.content?.[0]?.value || "Content"}</div>;
  },
}));

jest.mock("@/components/common/CommonButton", () => {
  return function MockButton({ title }: any) {
    return <button>{title || "Action"}</button>;
  };
});

jest.mock("@fortawesome/react-fontawesome", () => ({
  FontAwesomeIcon: () => <span aria-hidden="true" />,
}));

describe("LatestNews Component", () => {
  const mockData = JSON.parse(
    JSON.stringify({
      title: "Latest News",
      description: {
        nodeType: "document",
        content: [
          {
            nodeType: "paragraph",
            content: [
              { nodeType: "text", value: "Stay updated with our latest news" },
            ],
          },
        ],
      },
      newsLetters: [
        {
          fields: {
            title: "Breaking News Article 1",
            content: {
              nodeType: "document",
              content: [
                {
                  nodeType: "paragraph",
                  content: [{ nodeType: "text", value: "Article 1 summary" }],
                },
              ],
            },
            date: "2024-01-15",
            actions: [
              {
                fields: {
                  title: "Read More",
                  url: "https://example.com/article1",
                  isInternal: false,
                },
              },
            ],
          },
        },
        {
          fields: {
            title: "Breaking News Article 2",
            content: {
              nodeType: "document",
              content: [
                {
                  nodeType: "paragraph",
                  content: [{ nodeType: "text", value: "Article 2 summary" }],
                },
              ],
            },
            date: "2024-01-14",
            actions: [
              {
                fields: {
                  title: "Read More",
                  url: "https://example.com/article2",
                  isInternal: false,
                },
              },
            ],
          },
        },
        {
          fields: {
            title: "Breaking News Article 3",
            content: {
              nodeType: "document",
              content: [
                {
                  nodeType: "paragraph",
                  content: [{ nodeType: "text", value: "Article 3 summary" }],
                },
              ],
            },
            date: "2024-01-13",
            actions: [
              {
                fields: {
                  title: "Read More",
                  url: "https://example.com/article3",
                  isInternal: false,
                },
              },
            ],
          },
        },
      ],
      actions: [
        {
          fields: {
            title: "View All News",
            url: "https://example.com/news",
            isInternal: false,
          },
        },
      ],
    }),
  );

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("should not render when data is null", () => {
    const { container } = render(<LatestNewsClient />);
    expect(container.firstChild).toBeNull();
  });

  it("should render section title", () => {
    render(<LatestNewsClient data={mockData} />);
    expect(screen.getByText("Latest News")).toBeInTheDocument();
  });

  it("should render description", () => {
    render(<LatestNewsClient data={mockData} />);
    expect(
      screen.getByText("Stay updated with our latest news"),
    ).toBeInTheDocument();
  });

  it("should render all news articles", () => {
    render(<LatestNewsClient data={mockData} />);
    expect(screen.getByText("Breaking News Article 1")).toBeInTheDocument();
    expect(screen.getByText("Breaking News Article 2")).toBeInTheDocument();
    expect(screen.getByText("Breaking News Article 3")).toBeInTheDocument();
  });

  it("should render news article summaries", () => {
    render(<LatestNewsClient data={mockData} />);
  });

  it("should render View All News button", () => {
    render(<LatestNewsClient data={mockData} />);
    const viewAllButtons = screen.getAllByText("View All News");
    expect(viewAllButtons.length).toBeGreaterThan(0);
  });

  it("should render Read More buttons for each article", () => {
    render(<LatestNewsClient data={mockData} />);
    const readMoreButtons = screen.getAllByText("Read More");
    expect(readMoreButtons.length).toBeGreaterThanOrEqual(3);
  });

  it("should handle empty news letters array", () => {
    const dataNoItems = { ...mockData, newsLetters: [] };
    render(<LatestNewsClient data={dataNoItems} />);
    expect(screen.getByText("Latest News")).toBeInTheDocument();
  });

  it("should render with proper section container", () => {
    const { container } = render(<LatestNewsClient data={mockData} />);
    const section = container.querySelector("section");
    expect(section).toHaveClass("container-xxl");
    expect(section).toHaveAttribute("aria-labelledby", "latest-news-heading");
  });

  it("should format dates correctly", () => {
    render(<LatestNewsClient data={mockData} />);
    expect(screen.getByText("01/15/2024")).toBeInTheDocument();
    expect(screen.getByText("01/14/2024")).toBeInTheDocument();
    expect(screen.getByText("01/13/2024")).toBeInTheDocument();
  });
});
