import { getPage, getBacktoTop } from "@/services/getPage";

jest.mock("@/lib/contentfulClient", () => ({
  __esModule: true,
  default: {
    getEntries: jest.fn(),
  },
}));

jest.mock("@/lib/contentfulResolver", () => ({
  __esModule: true,
  resolveContentfulClient: async () =>
    require("@/lib/contentfulClient").default,
}));

const client = require("@/lib/contentfulClient").default;

describe("getPage service", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("returns first page entry when found", async () => {
    const entry = { sys: { id: "p1" }, fields: { slug: "home" } };
    (client.getEntries as jest.Mock).mockResolvedValue({ items: [entry] });

    const res = await getPage("home");

    expect(client.getEntries).toHaveBeenCalledTimes(1);
    expect(client.getEntries).toHaveBeenCalledWith({
      content_type: "page",
      include: 10,
      limit: 1,
      locale: "en-US",
      "fields.slug": "home",
    });
    expect(res).toBe(entry);
  });

  it("returns null when no page entry found", async () => {
    (client.getEntries as jest.Mock).mockResolvedValue({ items: [] });

    const res = await getPage("missing");
    expect(client.getEntries).toHaveBeenCalledTimes(1);
    expect(res).toBeNull();
  });
});

describe("getBacktoTop service", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("returns first button entry when found", async () => {
    const entry = { sys: { id: "b1" }, fields: { slug: "back-to-top-button" } };
    (client.getEntries as jest.Mock).mockResolvedValue({ items: [entry] });

    const res = await getBacktoTop();

    expect(client.getEntries).toHaveBeenCalledTimes(1);
    expect(client.getEntries).toHaveBeenCalledWith({
      content_type: "button",
      include: 5,
      limit: 1,
      locale: "en-US",
      "fields.slug": "back-to-top-button",
    });
    expect(res).toBe(entry);
  });

  it("returns null when no button entry found", async () => {
    (client.getEntries as jest.Mock).mockResolvedValue({ items: [] });

    const res = await getBacktoTop();
    expect(client.getEntries).toHaveBeenCalledTimes(1);
    expect(res).toBeNull();
  });
});
