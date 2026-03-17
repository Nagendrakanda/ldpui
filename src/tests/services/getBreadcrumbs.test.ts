import { getBreadcrumbs } from "@/services/getBreadcrumbs";

const getEntries = jest.fn();
jest.mock("@/lib/contentfulClient", () => ({
  __esModule: true,
  getContentfulClient: jest.fn(() => ({ getEntries })),
}));

describe("getBreadcrumbs service", () => {
  beforeEach(() => {
    getEntries.mockReset();
  });

  it("returns first entry when entries are present", async () => {
    const entry = { sys: { id: "1" }, fields: { foo: "bar" } };
    getEntries.mockResolvedValue({ items: [entry] });

    const res = await getBreadcrumbs();

    expect(getEntries).toHaveBeenCalledTimes(1);
    expect(getEntries).toHaveBeenCalledWith({
      content_type: "breadCrumb",
      "fields.slug": "breadcrumbs",
      include: 5,
      locale: "en-US",
      limit: 1,
    });
    expect(res).toBe(entry);
  });

  it("returns null when no entries found", async () => {
    getEntries.mockResolvedValue({ items: [] });

    const res = await getBreadcrumbs();

    expect(getEntries).toHaveBeenCalledTimes(1);
    expect(res).toBeNull();
  });
});
