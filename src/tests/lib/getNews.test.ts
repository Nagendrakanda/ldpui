import { LANGUAGE_TO_LOCALE } from "@/utils/constants";
import { getNewsLetters } from "@/services/getNews";

const getEntries = jest.fn();
jest.mock("@/lib/contentfulClient", () => {
  return {
    __esModule: true,
    getContentfulClient: jest.fn(() => ({ getEntries })),
  };
});

describe("getNewsLetters", () => {
  beforeEach(() => {
    getEntries.mockReset();
  });

  it("fetches newsletters with default English locale and returns items", async () => {
    const items = [{ id: 1 }, { id: 2 }];
    getEntries.mockResolvedValue({ items });

    const result = await getNewsLetters();

    expect(getEntries).toHaveBeenCalledTimes(1);
    expect(getEntries).toHaveBeenCalledWith(
      expect.objectContaining({
        content_type: "newsLetters",
        order: ["-fields.date"],
        include: 5,
        locale: LANGUAGE_TO_LOCALE.English,
      }),
    );
    expect(result).toEqual(items);
  });

  it("uses provided locale when fetching newsletters", async () => {
    const items: any[] = [];
    getEntries.mockResolvedValue({ items });

    const result = await getNewsLetters("es-US");

    expect(getEntries).toHaveBeenCalledWith(
      expect.objectContaining({ locale: "es-US" }),
    );
    expect(result).toEqual(items);
  });

  it("returns empty array when items is undefined", async () => {
    getEntries.mockResolvedValue({});

    const result = await getNewsLetters();

    expect(result).toEqual([]);
  });
});
