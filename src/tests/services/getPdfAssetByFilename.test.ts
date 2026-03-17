/**
 * @jest-environment node
 */

import { getPdfAssetByFilename } from "@/services/getPdfAssetByFilename";

const getAssets = jest.fn();
jest.mock("@/lib/contentfulClient", () => ({
  __esModule: true,
  getContentfulClient: jest.fn(() => ({ getAssets })),
}));

describe("getPdfAssetByFilename", () => {
  beforeEach(() => {
    getAssets.mockReset();
  });

  it("returns fileNotFound when no matching assets are found", async () => {
    getAssets.mockResolvedValue({ items: [] });

    const result = await getPdfAssetByFilename("missing.pdf");

    expect(getAssets).toHaveBeenCalledWith({
      "fields.file.fileName": "missing.pdf",
      limit: 1,
    });

    expect(result).toEqual({ error: "fileNotFound" });
  });

  it("returns assetInvalid when asset has no file URL", async () => {
    getAssets.mockResolvedValue({
      items: [
        {
          fields: {
            file: {},
          },
        },
      ],
    });

    const result = await getPdfAssetByFilename("no-url.pdf");

    expect(result).toEqual({ error: "assetInvalid" });
  });

  it("normalizes protocol-relative URLs starting with '//'", async () => {
    getAssets.mockResolvedValue({
      items: [
        {
          fields: {
            file: {
              url: "//cdn.contentful.com/assets/doc.pdf",
              contentType: "application/pdf",
            },
          },
        },
      ],
    });

    const result = await getPdfAssetByFilename("doc.pdf");

    expect(result).toEqual({
      assetUrl: "https://cdn.contentful.com/assets/doc.pdf",
      contentType: "application/pdf",
    });
  });

  it("returns absolute URL unchanged when it does not start with '//'", async () => {
    getAssets.mockResolvedValue({
      items: [
        {
          fields: {
            file: {
              url: "https://example.com/files/doc.pdf",
              contentType: "application/pdf",
            },
          },
        },
      ],
    });

    const result = await getPdfAssetByFilename("doc.pdf");

    expect(result).toEqual({
      assetUrl: "https://example.com/files/doc.pdf",
      contentType: "application/pdf",
    });
  });
});
