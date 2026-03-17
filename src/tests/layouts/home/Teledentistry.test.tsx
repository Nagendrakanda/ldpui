import { render, screen } from "@testing-library/react";
import Teledentistry from "@/layouts/home/Teledentistry";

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

describe("Teledentistry Component", () => {
  const mockData = JSON.parse(
    JSON.stringify({
      title: "Virtual Dental Care",
      description: {
        nodeType: "document",
        content: [
          {
            nodeType: "paragraph",
            content: [{ nodeType: "text", value: "Get dental advice online" }],
          },
        ],
      },
      features: [
        { fields: { title: "24/7 Access", content: "Available anytime" } },
        {
          fields: {
            title: "Expert Dentists",
            content: "Licensed professionals",
          },
        },
      ],
      cards: [
        {
          fields: {
            title: "24/7 Access",
            content: {
              nodeType: "document",
              content: [
                {
                  nodeType: "paragraph",
                  content: [{ nodeType: "text", value: "Available anytime" }],
                },
              ],
            },
            icon: {
              fields: {
                title: "Teledentistry Service",
              },
            },
          },
        },
        {
          fields: {
            title: "Expert Dentists",
            content: {
              nodeType: "document",
              content: [
                {
                  nodeType: "paragraph",
                  content: [
                    { nodeType: "text", value: "Licensed professionals" },
                  ],
                },
              ],
            },
            icon: {
              fields: {
                title: "Teledentistry Service",
              },
            },
          },
        },
      ],
      actions: [
        {
          fields: {
            title: "Get Started",
            link: [
              {
                fields: {
                  url: "https://teledent.example.com",
                  isInternal: false,
                },
              },
            ],
          },
        },
      ],
      image: [
        {
          fields: {
            title: "Teledentistry Service",
            file: { url: "//images.example.com/teledent.jpg" },
          },
        },
      ],
      icons: [
        {
          fields: {
            icon: {
              fields: {
                title: "Teledentistry Service",
                file: { url: "//images.example.com/teledent.jpg" },
              },
            },
          },
        },
      ],
    }),
  );

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("should not render when data is null", () => {
    const { container } = render(<Teledentistry />);
    expect(container.firstChild).toBeNull();
  });

  it("should render section title", () => {
    render(<Teledentistry data={mockData} />);
    expect(screen.getByText("Virtual Dental Care")).toBeInTheDocument();
  });

  it("should render description", () => {
    render(<Teledentistry data={mockData} />);
    expect(screen.getByText("Get dental advice online")).toBeInTheDocument();
  });

  it("should render all features", () => {
    render(<Teledentistry data={mockData} />);
    expect(screen.getByText("24/7 Access")).toBeInTheDocument();
    expect(screen.getByText("Expert Dentists")).toBeInTheDocument();
  });

  it("should render feature details", () => {
    render(<Teledentistry data={mockData} />);
    expect(screen.getByText("Available anytime")).toBeInTheDocument();
    expect(screen.getByText("Licensed professionals")).toBeInTheDocument();
  });

  it("should render CTA button", () => {
    render(<Teledentistry data={mockData} />);
    expect(screen.getByText("Get Started")).toBeInTheDocument();
  });

  it("should handle missing features", () => {
    const dataNoFeatures = { ...mockData, features: [] };
    render(<Teledentistry data={dataNoFeatures} />);
    expect(screen.getByText("Virtual Dental Care")).toBeInTheDocument();
  });

  it("should render with proper section container", () => {
    const { container } = render(<Teledentistry data={mockData} />);
    const section = container.querySelector("section");
    expect(section).toHaveClass("teledentistry-section text-white");
  });
});
