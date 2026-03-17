import { LANGUAGE_TO_LOCALE } from "@/utils/constants";
import { getHeader } from "@/services/getHeader";

const getEntries = jest.fn();
jest.mock("@/lib/contentfulClient", () => {
  return {
    __esModule: true,
    getContentfulClient: jest.fn(() => ({ getEntries })),
  };
});

describe("getHeader", () => {
  beforeEach(() => {
    getEntries.mockReset();
  });

  it("fetches header with default English locale and returns first item", async () => {
    const mockEntry = { sys: { id: "header-1" } };
    getEntries.mockResolvedValue({ items: [mockEntry] });

    const result = await getHeader();

    expect(getEntries).toHaveBeenCalledTimes(1);
    expect(getEntries).toHaveBeenCalledWith(
      expect.objectContaining({
        content_type: "mainHeader",
        "fields.slug": "header",
        include: 5,
        locale: LANGUAGE_TO_LOCALE.English,
        limit: 1,
      }),
    );
    expect(result).toBe(mockEntry);
  });

  it("uses the provided locale when passed in", async () => {
    const mockEntry = { sys: { id: "header-es" } };
    getEntries.mockResolvedValue({ items: [mockEntry] });

    const result = await getHeader("es-US");

    expect(getEntries).toHaveBeenCalledWith(
      expect.objectContaining({ locale: "es-US" }),
    );
    expect(result).toBe(mockEntry);
  });

  it("returns null when no header entries are found", async () => {
    getEntries.mockResolvedValue({ items: [] });

    const result = await getHeader();

    expect(result).toBeNull();
  });
});
