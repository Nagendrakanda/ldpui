import { LANGUAGE_TO_LOCALE } from "@/utils/constants";
import { getFooter } from "@/services/getFooter";

const getEntries = jest.fn();
jest.mock("@/lib/contentfulClient", () => {
  return {
    __esModule: true,
    getContentfulClient: jest.fn(() => ({ getEntries })),
  };
});

describe("getFooter", () => {
  beforeEach(() => {
    getEntries.mockReset();
  });

  it("fetches footer with default English locale and returns first item", async () => {
    const mockEntry = { sys: { id: "footer-1" } };
    getEntries.mockResolvedValue({ items: [mockEntry] });

    const result = await getFooter();

    expect(getEntries).toHaveBeenCalledTimes(1);
    expect(getEntries).toHaveBeenCalledWith(
      expect.objectContaining({
        content_type: "mainFooter",
        "fields.slug": "footer",
        include: 10,
        locale: LANGUAGE_TO_LOCALE.English,
        limit: 1,
      }),
    );
    expect(result).toBe(mockEntry);
  });

  it("uses the provided locale when passed in", async () => {
    const mockEntry = { sys: { id: "footer-es" } };
    getEntries.mockResolvedValue({ items: [mockEntry] });

    const result = await getFooter("es-US");

    expect(getEntries).toHaveBeenCalledWith(
      expect.objectContaining({ locale: "es-US" }),
    );
    expect(result).toBe(mockEntry);
  });

  it("returns null when no footer entries are found", async () => {
    getEntries.mockResolvedValue({ items: [] });

    const result = await getFooter();

    expect(result).toBeNull();
  });
});
