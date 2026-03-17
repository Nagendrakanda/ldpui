import { METADATA, contentfulConstants } from "@/utils/constants";

const getEntries = jest.fn();
jest.mock("@/lib/contentfulClient", () => ({
  __esModule: true,
  getContentfulClient: jest.fn(() => ({ getEntries })),
}));

jest.mock("@/services/formSubmit.service", () => ({
  logApiError: jest.fn(),
}));

const getClientMock = () => ({ getEntries });

const getFormSubmitMock = () =>
  jest.requireMock("@/services/formSubmit.service");

async function loadSitemapModule() {
  return await import("@/app/sitemap");
}

describe("sitemap.ts", () => {
  const originalEnv = process.env.PREVIEW_SITE_URL;

  beforeEach(() => {
    jest.clearAllMocks();
    jest.resetModules();
  });

  afterEach(() => {
    process.env.PREVIEW_SITE_URL = originalEnv;
  });

  it("builds sitemap using PREVIEW_SITE_URL and contentful entries", async () => {
    process.env.PREVIEW_SITE_URL = "https://env-site.example.com";

    const { getEntries } = getClientMock();

    getEntries.mockResolvedValue({
      items: [
        // Home page slug (should map to "/" and avoid duplicate root)
        {
          fields: { slug: contentfulConstants.homePageSlug, routeName: "home" },
        },
        // A normal page with routeName
        { fields: { slug: "about", routeName: "about-us" } },
        // A page without routeName (falls back to slug)
        { fields: { slug: "contact" } },
        // An entry with missing slug should be skipped
        { fields: { slug: "" } },
      ],
    });

    const sitemapModule = await loadSitemapModule();
    const urls = await sitemapModule.default();

    // First entry should always be the root URL
    expect(urls[0].url).toBe("https://env-site.example.com/");
    expect(urls[0].priority).toBe(1);

    const urlsWithoutDates = urls.map((u) => ({
      url: u.url,
      changeFrequency: u.changeFrequency,
      priority: u.priority,
    }));

    expect(urlsWithoutDates).toEqual([
      {
        url: "https://env-site.example.com/",
        changeFrequency: "weekly",
        priority: 1,
      },
      {
        url: "https://env-site.example.comabout-us",
        changeFrequency: "weekly",
        priority: 0.7,
      },
      {
        url: "https://env-site.example.comcontact",
        changeFrequency: "weekly",
        priority: 0.7,
      },
    ]);
  });

  it("falls back to METADATA.siteUrl when env var is not set", async () => {
    delete process.env.PREVIEW_SITE_URL;

    const { getEntries } = getClientMock();
    getEntries.mockResolvedValue({ items: [] });

    const sitemapModule = await loadSitemapModule();
    const urls = await sitemapModule.default();

    expect(urls[0].url).toBe(`${METADATA.siteUrl}/`);
  });

  it("logs and still returns base URL when contentful client throws", async () => {
    process.env.PREVIEW_SITE_URL = "https://env-site.example.com";

    const { getEntries } = getClientMock();
    const { logApiError } = getFormSubmitMock();

    const error = new Error("Contentful failure");
    getEntries.mockRejectedValue(error);

    const sitemapModule = await loadSitemapModule();
    const urls = await sitemapModule.default();

    expect(logApiError).toHaveBeenCalledTimes(1);

    // Should still contain at least the root URL
    expect(urls.length).toBe(1);
    expect(urls[0].url).toBe("https://env-site.example.com/");
  });
});
