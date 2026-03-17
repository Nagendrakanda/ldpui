/* eslint-disable @typescript-eslint/no-explicit-any */
import React from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import SearchLayout from "@/layouts/home/SearchLayout";
import { SearchTexts } from "@/utils/constants";

const pushMock = jest.fn();
const replaceMock = jest.fn();

jest.mock("next/navigation", () => ({
  useSearchParams: jest.fn(),
  usePathname: jest.fn(),
  useRouter: () => ({
    push: pushMock,
    replace: replaceMock,
    prefetch: jest.fn(),
  }),
}));

jest.mock("next/link", () => ({
  __esModule: true,
  default: ({ href, children, ...rest }: any) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));

jest.mock("next/image", () => ({
  __esModule: true,
  default: (props: any) => {
    const { fill, ...rest } = props;
    // eslint-disable-next-line jsx-a11y/alt-text
    return <img {...rest} />;
  },
}));

jest.mock("@/utils/commonHelper", () => ({
  getSafeImageSrc: jest.fn((url?: string) => (url ? `safe-${url}` : "")),
  getPaginationRange: jest.fn((_: number, total: number) =>
    Array.from({ length: total }, (_, i) => i + 1),
  ),
}));

const getSearchParamsMock = () => {
  const { useSearchParams } = jest.requireMock("next/navigation");
  return useSearchParams as jest.Mock;
};

const getPathnameMock = () => {
  const { usePathname } = jest.requireMock("next/navigation");
  return usePathname as jest.Mock;
};

const getFetchMock = () => globalThis.fetch as jest.Mock;

const baseData: any = {
  layout: "section-layout-14",
  bulletPoints: ["member", "broker"],
  secondaryImage: [
    {
      fields: {
        file: { url: "//no-results.png" },
      },
    },
  ],
};

describe("SearchLayout", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    globalThis.fetch = jest.fn();
    const useSearchParams = getSearchParamsMock();
    useSearchParams.mockReturnValue({
      get: jest.fn(() => null),
    });
    const usePathname = getPathnameMock();
    usePathname.mockReturnValue("/search");
    // ensure a stable origin for display URLs
    Object.defineProperty(globalThis, "location", {
      value: { origin: "http://localhost" },
      writable: true,
    });
  });

  it("shows prompt when no keyword is provided", () => {
    render(<SearchLayout data={baseData} />);

    expect(screen.getByText(SearchTexts.enterSearchTerm)).toBeInTheDocument();

    const fetchMock = getFetchMock();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("shows loading state while search is in progress", async () => {
    const useSearchParams = getSearchParamsMock();
    useSearchParams.mockReturnValue({
      get: jest.fn(() => "dentist"),
    });

    const searchContent = getFetchMock();
    // never-resolving promise keeps loading true
    searchContent.mockReturnValue(new Promise(() => {}));

    render(<SearchLayout data={baseData} />);

    expect(await screen.findByText(SearchTexts.searching)).toBeInTheDocument();
    expect(screen.getByText(SearchTexts.loading)).toBeInTheDocument();
  });

  it("renders no-results state with image when search returns empty", async () => {
    const useSearchParams = getSearchParamsMock();
    useSearchParams.mockReturnValue({
      get: jest.fn(() => "benefits"),
    });

    const searchContent = getFetchMock();
    searchContent.mockResolvedValue({
      ok: true,
      json: jest.fn().mockResolvedValue([]),
    });

    render(<SearchLayout data={baseData} />);

    await screen.findByText(SearchTexts.noResultsTitleGeneral);

    expect(
      screen.getByText(SearchTexts.noResultsTitleGeneral),
    ).toBeInTheDocument();
    expect(
      screen.getByAltText(SearchTexts.noResultsImageAlt),
    ).toBeInTheDocument();
  });

  it("submits search form and pushes new route", () => {
    const useSearchParams = getSearchParamsMock();
    useSearchParams.mockReturnValue({
      get: jest.fn(() => null),
    });

    render(<SearchLayout data={baseData} />);

    const input = screen.getByPlaceholderText(SearchTexts.searchPlaceholder);
    fireEvent.change(input, { target: { value: "  dentists  " } });

    const form = input.closest("form") as HTMLFormElement;
    fireEvent.submit(form);

    expect(pushMock).toHaveBeenCalledWith("/search?q=dentists");
  });

  it("encodes spaces as plus in search query param", () => {
    const useSearchParams = getSearchParamsMock();
    useSearchParams.mockReturnValue({
      get: jest.fn(() => null),
    });

    render(<SearchLayout data={baseData} />);

    const input = screen.getByPlaceholderText(SearchTexts.searchPlaceholder);
    fireEvent.change(input, { target: { value: "dental plans" } });

    const form = input.closest("form") as HTMLFormElement;
    fireEvent.submit(form);

    expect(pushMock).toHaveBeenCalledWith("/search?q=dental+plans");
  });

  it("encodes special characters in submitted search query", () => {
    const useSearchParams = getSearchParamsMock();
    useSearchParams.mockReturnValue({
      get: jest.fn(() => null),
    });

    render(<SearchLayout data={baseData} />);

    const input = screen.getByPlaceholderText(SearchTexts.searchPlaceholder);
    fireEvent.change(input, {
      target: { value: "<script>alert(1)</script> dental@plans!!!" },
    });

    const form = input.closest("form") as HTMLFormElement;
    fireEvent.submit(form);

    expect(pushMock).toHaveBeenCalledWith(
      "/search?q=%3Cscript%3Ealert(1)%3C%2Fscript%3E+dental%40plans!!!",
    );
  });

  it("normalizes incoming query param before search", async () => {
    const useSearchParams = getSearchParamsMock();
    useSearchParams.mockReturnValue({
      get: jest.fn(() => "dental+plans<script>"),
    });

    const searchContent = getFetchMock();
    searchContent.mockResolvedValue({
      ok: true,
      json: jest.fn().mockResolvedValue([]),
    });

    render(<SearchLayout data={baseData} />);

    await screen.findByText(SearchTexts.noResultsTitleGeneral);
    expect(searchContent).toHaveBeenCalledWith(
      "/api/search?q=dental+plans%3Cscript%3E",
      {
        method: "GET",
        cache: "no-store",
      },
    );
  });

  it("paginates results and scrolls to top on page change", async () => {
    const useSearchParams = getSearchParamsMock();
    useSearchParams.mockReturnValue({
      get: jest.fn(() => "many"),
    });

    const manyResults = Array.from({ length: 25 }, (_, i) => ({
      type: "page",
      title: `Result ${i + 1}`,
      metaDescription: `Description ${i + 1}`,
      slug: `result-${i + 1}`,
    }));

    const searchContent = getFetchMock();
    searchContent.mockResolvedValue({
      ok: true,
      json: jest.fn().mockResolvedValue(manyResults),
    });

    const scrollSpy = jest.spyOn(globalThis, "scrollTo").mockImplementation();

    render(<SearchLayout data={baseData} />);

    // First page should show Result 1 but not Result 25
    await screen.findByText("Result 1");
    expect(screen.queryByText("Result 25")).not.toBeInTheDocument();

    // Click page 2 button
    const page2Button = await screen.findByRole("button", { name: "2" });
    fireEvent.click(page2Button);

    expect(screen.getByText("Result 11")).toBeInTheDocument();
    expect(scrollSpy).toHaveBeenCalled();

    scrollSpy.mockRestore();
  });

  it("prioritizes page or section description matches over title-only matches", async () => {
    const useSearchParams = getSearchParamsMock();
    useSearchParams.mockReturnValue({
      get: jest.fn(() => "network providers"),
    });

    const searchContent = getFetchMock();
    searchContent.mockResolvedValue({
      ok: true,
      json: jest.fn().mockResolvedValue([
        {
          type: "page",
          title: "General information",
          metaDescription:
            "Find in-network providers and compare provider options for members and families.",
          slug: "general-information",
        },
        {
          type: "page",
          title: "Network Providers",
          slug: "network-providers",
        },
      ]),
    });

    render(<SearchLayout data={baseData} />);

    const headings = await screen.findAllByRole("heading", { level: 2 });
    expect(headings[0]).toHaveTextContent("General information");
    expect(headings[1]).toHaveTextContent("Network Providers");
  });

  it("renders metaDescription returned by search API", async () => {
    const useSearchParams = getSearchParamsMock();
    useSearchParams.mockReturnValue({
      get: jest.fn(() => "uniquekeyword"),
    });

    const searchContent = getFetchMock();
    searchContent.mockResolvedValue({
      ok: true,
      json: jest.fn().mockResolvedValue([
        {
          type: "page",
          title: "Short title words only",
          metaDescription: "uniquekeyword appears in this description text",
          slug: "short-entry",
        },
      ]),
    });

    const { container } = render(<SearchLayout data={baseData} />);

    await screen.findByText("Short title words only");
    const descriptionElement = container.querySelector(
      ".search-results-list .text-body",
    );

    expect(descriptionElement).toHaveTextContent("uniquekeyword");
  });

  it("renders file results with correct file type icons and links", async () => {
    const useSearchParams = getSearchParamsMock();
    useSearchParams.mockReturnValue({
      get: jest.fn(() => "files"),
    });

    const searchContent = getFetchMock();
    searchContent.mockResolvedValue({
      ok: true,
      json: jest.fn().mockResolvedValue({
        content: [],
        files: [
          {
            title: "PDF File",
            fileName: "doc.pdf",
            contentType: "application/pdf",
          },
          {
            title: "Video File",
            fileName: "clip.mp4",
            contentType: "video/mp4",
          },
        ],
      }),
    });

    render(<SearchLayout data={baseData} />);

    await screen.findByText("PDF File");
    expect(screen.getByAltText("pdf-icon")).toBeInTheDocument();
    expect(screen.getByAltText("mp4-icon")).toBeInTheDocument();
  });

  it("normalizes search query in URL and uses persona routing", async () => {
    const useSearchParams = getSearchParamsMock();
    useSearchParams.mockReturnValue({
      get: jest.fn(() => "https://example.com/members-benefits"),
      toString: () => "q=https://example.com/members-benefits",
    });

    const searchContent = getFetchMock();
    searchContent.mockResolvedValue({
      ok: true,
      json: jest.fn().mockResolvedValue([
        {
          type: "page",
          title: "Member Benefits",
          slug: "members-benefits",
        },
      ]),
    });

    render(<SearchLayout data={baseData} />);

    await screen.findByText("Member Benefits");
    expect(replaceMock).toHaveBeenCalledWith("/search?q=example.com%2Fmembers-benefits");
    const link = screen.getByRole("link", { name: /members\/benefits/i });
    expect(link).toHaveAttribute("href", "/members/benefits");
  });
});
