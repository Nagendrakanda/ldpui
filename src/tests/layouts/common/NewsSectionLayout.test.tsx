/* eslint-disable @typescript-eslint/no-explicit-any */
import React from "react";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import NewsSectionLayout from "@/layouts/common/NewsSectionLayout";

jest.mock("next/image", () => ({
  __esModule: true,
  default: (props: any) => {
    const { alt, ...rest } = props;
    return <img {...rest} alt={alt ?? "test-icon"} />;
  },
}));

const pushMock = jest.fn();

jest.mock("next/navigation", () => ({
  useSearchParams: jest.fn(),
  useRouter: () => ({
    push: pushMock,
    replace: jest.fn(),
    prefetch: jest.fn(),
  }),
}));

jest.mock("@contentful/rich-text-react-renderer", () => ({
  documentToReactComponents: (doc: any) => {
    if (!doc) return null;
    if (typeof doc === "string") return <span>{doc}</span>;
    const text = doc?.content?.[0]?.content?.[0]?.value ?? "Rich text";
    return <span>{text}</span>;
  },
}));

jest.mock("@/utils/commonHelper", () => ({
  formatDate: jest.fn((date: string | undefined) =>
    date ? `formatted-${date}` : "",
  ),
  getSafeImageSrc: jest.fn((url?: string) => (url ? `safe-${url}` : "")),
}));

const makeRichText = (text: string) => ({
  nodeType: "document",
  content: [
    {
      nodeType: "paragraph",
      content: [{ nodeType: "text", value: text }],
    },
  ],
});

const baseNewsEntries: any[] = [
  {
    fields: {
      title: "News 1",
      slug: "news-1",
      date: "2024-01-01",
      category: "Category A",
      content: makeRichText("Content 1"),
    },
  },
  {
    fields: {
      title: "News 2",
      slug: "news-2",
      date: "2024-01-02",
      category: "Category A",
      content: makeRichText("Content 2"),
    },
  },
  {
    fields: {
      title: "News 3",
      slug: "news-3",
      date: "2024-01-03",
      category: "Category A",
      content: makeRichText("Content 3"),
    },
  },
  {
    fields: {
      title: "News 4",
      slug: "news-4",
      date: "2024-01-04",
      category: "Category B",
      content: makeRichText("Content 4"),
    },
  },
  // invalid entry to cover mapping guard
  {
    fields: {
      title: 123,
      slug: "invalid",
      date: "2024-01-05",
      category: "Category C",
      content: makeRichText("Invalid"),
    },
  },
];

const baseData: any = {
  title: "Company News",
  subTitle: makeRichText("Stay informed"),
  forms: [
    {
      fields: {
        placeholder: "Search news",
      },
    },
  ],
  cards: [
    {
      fields: {
        title: "No news found",
        subTitle: makeRichText("Try adjusting your search"),
        image: [
          {
            fields: {
              file: { url: "/no-results.png" },
              description: "No results image",
            },
          },
        ],
      },
    },
  ],
};

const getCommonHelperMocks = () => {
  return jest.requireMock("@/utils/commonHelper");
};

const getSearchParamsMock = () => {
  const { useSearchParams } = jest.requireMock("next/navigation");
  return useSearchParams as jest.Mock;
};

describe("NewsSectionLayout", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    const useSearchParams = getSearchParamsMock();
    useSearchParams.mockReturnValue({
      get: jest.fn(() => null),
    });
  });

  it("renders news list with pagination", async () => {
    const { formatDate } = getCommonHelperMocks();

    render(<NewsSectionLayout data={baseData} newsEntries={baseNewsEntries} />);

    // waits for news to be loaded via effect
    await screen.findByText("News 4");

    expect(screen.getByText("Company News")).toBeInTheDocument();
    expect(screen.getByText("Stay informed")).toBeInTheDocument();

    // First page shows the latest three items (sorted desc by date)
    expect(screen.getByText("News 4")).toBeInTheDocument();
    expect(screen.getByText("News 3")).toBeInTheDocument();
    expect(screen.getByText("News 2")).toBeInTheDocument();
    expect(screen.queryByText("News 1")).toBeInTheDocument();

    // Pagination buttons
    const page1Button = screen.getByRole("button", { name: "1" });
    expect(page1Button).toBeInTheDocument();

    // formatDate is only used for search matching, not list rendering
    expect(formatDate).not.toHaveBeenCalled();

    // Switch to second page
    expect(screen.getByText("News 1")).toBeInTheDocument();
    expect(screen.queryByText("News 4")).toBeInTheDocument();
  });

  it("filters news with search and shows empty state when no results", async () => {
    render(<NewsSectionLayout data={baseData} newsEntries={baseNewsEntries} />);

    await screen.findByText("News 4");

    const searchInput = screen.getByPlaceholderText("Search news");

    // Filter down to a specific item
    fireEvent.change(searchInput, { target: { value: "News 2" } });

    await waitFor(() => {
      expect(screen.getByText("News 2")).toBeInTheDocument();
      expect(screen.queryByText("News 4")).not.toBeInTheDocument();
    });

    // No results case
    fireEvent.change(searchInput, { target: { value: "No match" } });

    await waitFor(() => {
      expect(screen.getByText("No news found")).toBeInTheDocument();
      expect(screen.getByText("Try adjusting your search")).toBeInTheDocument();
      expect(screen.getByAltText("No results image")).toBeInTheDocument();
    });
  });

  it("renders gracefully when no forms are provided (no search input)", async () => {
    const dataWithoutForms = { ...baseData, forms: [] };

    render(
      <NewsSectionLayout
        data={dataWithoutForms}
        newsEntries={baseNewsEntries}
      />,
    );

    await screen.findByText("News 4");

    expect(
      screen.queryByPlaceholderText("Search news"),
    ).not.toBeInTheDocument();
  });

  it("navigates to news detail and preserves page param", async () => {
    const manyEntries = Array.from({ length: 13 }, (_, i) => ({
      fields: {
        title: `News ${i + 1}`,
        slug: `news-${i + 1}`,
        date: `2024-01-${String(i + 1).padStart(2, "0")}`,
        category: "Category",
        content: makeRichText(`Content ${i + 1}`),
      },
    }));

    const useSearchParams = getSearchParamsMock();
    useSearchParams.mockReturnValue({
      get: jest.fn(() => "2"),
    });

    render(<NewsSectionLayout data={baseData} newsEntries={manyEntries} />);

    await screen.findByText("News 1");
    const newsButton = screen.getByText("News 1").closest("button") as HTMLButtonElement;
    fireEvent.click(newsButton);

    expect(pushMock).toHaveBeenCalledWith("/about/news/news-1?page=2");
  });

  it("trims leading spaces in search input", async () => {
    render(<NewsSectionLayout data={baseData} newsEntries={baseNewsEntries} />);
    await screen.findByText("News 4");

    const searchInput = screen.getByPlaceholderText("Search news");
    fireEvent.change(searchInput, { target: { value: "   News 2" } });
    expect((searchInput as HTMLInputElement).value).toBe("News 2");
  });

  it("matches formatted dates in search query", async () => {
    render(<NewsSectionLayout data={baseData} newsEntries={baseNewsEntries} />);
    await screen.findByText("News 4");

    const searchInput = screen.getByPlaceholderText("Search news");
    fireEvent.change(searchInput, { target: { value: "formatted-2024-01-02" } });

    await waitFor(() => {
      expect(screen.getByText("News 2")).toBeInTheDocument();
      expect(screen.queryByText("News 4")).not.toBeInTheDocument();
    });
  });
});
