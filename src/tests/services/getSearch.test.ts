import { getSearch } from "@/services/getSearch";

const mockGetEntries = jest.fn();

jest.mock("@/lib/contentfulClient", () => ({
  __esModule: true,
  getContentfulClient: jest.fn(() => ({
    getEntries: mockGetEntries,
  })),
}));

describe("getSearch", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockGetEntries.mockReset();
  });

  it("returns empty content/files for empty keyword", async () => {
    const result = await getSearch("");
    expect(result).toEqual({ content: [], files: [] });
    expect(mockGetEntries).not.toHaveBeenCalled();
  });

  it("queries required content types and returns mapped results", async () => {
    mockGetEntries
      .mockResolvedValueOnce({
        items: [
          {
            fields: {
              title: "Network Providers",
              metaDescription: "Find providers",
              metaTitle: "Providers",
              metaKeywords: "provider",
              slug: "providers-network",
              routeName: "find-a-provider",
              isSecured: false,
            },
          },
        ],
      })
      .mockResolvedValueOnce({ items: [] })
      .mockResolvedValueOnce({
        items: [
          {
            fields: {
              title: "Provider Directory PDF",
              files: {
                fields: {
                  file: {
                    url: "//cdn.example.com/provider.pdf",
                    contentType: "application/pdf",
                    fileName: "provider.pdf",
                  },
                },
              },
            },
          },
        ],
      })
      .mockResolvedValueOnce({ items: [] });

    const result = await getSearch("provider");

    expect(mockGetEntries).toHaveBeenCalledTimes(4);
    expect(mockGetEntries).toHaveBeenNthCalledWith(
      1,
      expect.objectContaining({ content_type: "page" }),
    );
    expect(mockGetEntries).toHaveBeenNthCalledWith(
      2,
      expect.objectContaining({ content_type: "section" }),
    );
    expect(mockGetEntries).toHaveBeenNthCalledWith(
      3,
      expect.objectContaining({ content_type: "link", query: "provider" }),
    );
    expect(mockGetEntries).toHaveBeenNthCalledWith(
      4,
      expect.objectContaining({ content_type: "newsLetters" }),
    );

    expect(result.content).toHaveLength(1);
    expect(result.content[0]).toMatchObject({
      type: "page",
      title: "Network Providers",
      route: "find-a-provider",
    });
    expect(result.files).toEqual([
      {
        type: "file",
        title: "Provider Directory PDF",
        url: "//cdn.example.com/provider.pdf",
        contentType: "application/pdf",
        fileName: "provider.pdf",
      },
    ]);
  });

  it("filters secured pages, includes section fallback routes, and trims newsletter description", async () => {
    const longContent = `fallback section query ${"x".repeat(300)}`;
    mockGetEntries
      .mockResolvedValueOnce({
        items: [
          {
            fields: {
              title: "Public Page",
              slug: "public-page",
              isSecured: false,
            },
          },
          {
            fields: {
              title: "Secured Page",
              slug: "secured-page",
              isSecured: true,
            },
          },
        ],
      })
      .mockResolvedValueOnce({
        items: [
          {
            fields: {
              title: "Matches Existing Parent",
              parentRoute: "public-page",
              description: "sample",
            },
          },
          {
            fields: {
              title: "Fallback Section",
              slug: "fallback-sec",
              parentRoute: "/some-missing-page",
              description: "fallback section query hit",
            },
          },
          {
            fields: {
              title: "Skip Secured Docs",
              parentRoute: "/secured-documents/foo",
              description: "query match",
            },
          },
        ],
      })
      .mockResolvedValueOnce({
        items: [
          {
            fields: {
              title: "No filename",
              files: {
                fields: {
                  file: {
                    url: "//cdn/file.pdf",
                    contentType: "application/pdf",
                  },
                },
              },
            },
          },
        ],
      })
      .mockResolvedValueOnce({
        items: [
          {
            fields: {
              title: "Newsletter Match",
              slug: "news-one",
              content: longContent,
            },
          },
          {
            fields: {
              title: "No Slug Newsletter",
              slug: "",
              content: "ignored",
            },
          },
        ],
      });

    const result = await getSearch("fallback section query");

    expect(
      result.content.find((x) => x.slug === "secured-page"),
    ).toBeUndefined();
    const fallbackSection = result.content.find(
      (x) => x.slug === "fallback-sec",
    );
    expect(fallbackSection).toMatchObject({
      type: "section",
      route: "/some-missing-page",
    });

    const newsletter = result.content.find((x) => x.type === "newsLetters");
    expect(newsletter?.route).toContain("/news-one");
    expect(newsletter?.metaDescription?.length).toBe(223);
    expect(newsletter?.metaDescription?.endsWith("...")).toBe(true);

    expect(result.files).toEqual([]);
  });

  it("matches normalized query tokens against rich text fields", async () => {
    mockGetEntries
      .mockResolvedValueOnce({
        items: [
          {
            fields: {
              title: "Dental Benefits",
              slug: "dental-benefits",
              isSecured: "false",
            },
          },
        ],
      })
      .mockResolvedValueOnce({
        items: [
          {
            fields: {
              title: "Rich section",
              parentRoute: "dental-benefits",
              primaryContent: {
                content: [
                  {
                    nodeType: "paragraph",
                    content: [{ nodeType: "text", value: "multi word phrase" }],
                  },
                ],
              },
            },
          },
        ],
      })
      .mockResolvedValueOnce({ items: [] })
      .mockResolvedValueOnce({ items: [] });

    const result = await getSearch("multi-word,phrase");
    expect(result.content.some((x) => x.slug === "dental-benefits")).toBe(true);
  });
});
