import { getSubNavbar } from "@/services/getSubNavbar";

const getEntries = jest.fn();
jest.mock("@/lib/contentfulClient", () => ({
  __esModule: true,
  getContentfulClient: jest.fn(() => ({ getEntries })),
}));

describe("getSubNavbar service", () => {
  beforeEach(() => {
    getEntries.mockReset();
  });

  it("returns first sub-navbar entry when found", async () => {
    const entry = { sys: { id: "s1" }, fields: { slug: "sub-navbar" } };
    getEntries.mockResolvedValue({ items: [entry] });

    const res = await getSubNavbar();

    expect(getEntries).toHaveBeenCalledTimes(1);
    expect(getEntries).toHaveBeenCalledWith({
      content_type: "linkSection",
      "fields.slug": "sub-navbar",
      include: 5,
      limit: 1,
      locale: "en-US",
    });
    expect(res).toBe(entry);
  });

  it("returns null when no entries found", async () => {
    getEntries.mockResolvedValue({ items: [] });

    const res = await getSubNavbar();
    expect(getEntries).toHaveBeenCalledTimes(1);
    expect(res).toBeNull();
  });
});
