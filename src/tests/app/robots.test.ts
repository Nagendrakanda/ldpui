import { METADATA } from "@/utils/constants";

async function loadRobotsModule() {
  return await import("@/app/robots");
}

describe("robots.ts", () => {
  const originalEnv = process.env.PREVIEW_SITE_URL;

  afterEach(() => {
    process.env.PREVIEW_SITE_URL = originalEnv;
    jest.resetModules();
  });

  it("uses PREVIEW_SITE_URL when it is defined", async () => {
    process.env.PREVIEW_SITE_URL = "https://env-site.example.com";

    const robotsModule = await loadRobotsModule();
    const config = robotsModule.default();

    expect(config.rules).toEqual({ userAgent: "*", allow: "/" });
    expect(config.sitemap).toBe("https://env-site.example.com/sitemap.xml");
    expect(config.host).toBe("https://env-site.example.com");
  });

  it("falls back to METADATA.siteUrl when env var is not set", async () => {
    delete process.env.PREVIEW_SITE_URL;

    const robotsModule = await loadRobotsModule();
    const config = robotsModule.default();

    expect(config.sitemap).toBe(`${METADATA.siteUrl}/sitemap.xml`);
    expect(config.host).toBe(METADATA.siteUrl);
  });
});
