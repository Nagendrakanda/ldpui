import {
  toAbsoluteUrl,
  isAssetLink,
  isExternalWebsiteLink,
} from "@/utils/linkUtils";

describe("linkUtils", () => {
  const originalLocation = globalThis.location;

  beforeAll(() => {
    // Provide a predictable location for URL resolution
    // @ts-ignore
    delete globalThis.location;
    // @ts-ignore
    globalThis.location = {
      origin: "https://example.com",
      hostname: "example.com",
    } as Location;
  });

  afterAll(() => {
    // @ts-ignore
    globalThis.location = originalLocation;
  });

  describe("toAbsoluteUrl", () => {
    it("returns absolute URL when given a relative path", () => {
      const result = toAbsoluteUrl("/foo/bar");
      expect(result).toBe("https://example.com/foo/bar");
    });

    it("normalizes protocol-relative URLs", () => {
      const result = toAbsoluteUrl("//cdn.example.com/asset.js");
      expect(result).toBe("https://cdn.example.com/asset.js");
    });

    it("adds https scheme for bare domains", () => {
      const result = toAbsoluteUrl("libertydentalplan.com/path");
      expect(result).toBe("https://libertydentalplan.com/path");
    });

    it("returns the original string if URL construction throws", () => {
      const bad = "http://";
      const result = toAbsoluteUrl(bad);
      expect(result).toBe(bad);
    });
  });

  describe("isAssetLink", () => {
    it("detects common asset extensions", () => {
      expect(isAssetLink("/files/report.pdf")).toBe(true);
      expect(isAssetLink("/image.JPG")).toBe(true);
      expect(isAssetLink("https://cdn.example.com/photo.png")).toBe(true);
    });

    it("returns false for non-asset paths", () => {
      expect(isAssetLink("/page/about")).toBe(false);
      expect(isAssetLink("mailto:test@example.com")).toBe(false);
    });

    it("returns false when URL parsing fails", () => {
      const result = isAssetLink("http://");
      expect(result).toBe(false);
    });
  });

  describe("isExternalWebsiteLink", () => {
    it("returns false for internal HTTP links", () => {
      expect(isExternalWebsiteLink("/internal/path")).toBe(false);
      expect(isExternalWebsiteLink("https://example.com/another")).toBe(false);
    });

    it("returns false for non-HTTP protocols", () => {
      expect(isExternalWebsiteLink("mailto:test@example.com")).toBe(false);
      expect(isExternalWebsiteLink("tel:123456789")).toBe(false);
    });

    it("returns false for asset links even if external", () => {
      expect(isExternalWebsiteLink("https://cdn.other.com/file.pdf")).toBe(
        false,
      );
    });

    it("returns true for non-asset external HTTP(S) links", () => {
      expect(isExternalWebsiteLink("https://other-domain.com/page")).toBe(true);
      expect(isExternalWebsiteLink("http://another.com")).toBe(true);
    });

    it("returns false when URL parsing fails", () => {
      expect(isExternalWebsiteLink("http://")).toBe(false);
    });
  });
});
