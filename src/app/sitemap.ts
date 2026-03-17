export const dynamic = "force-dynamic";
import type { MetadataRoute } from "next";
import { getContentfulClient } from "@/lib/contentfulClient";
import { contentfulConstants, METADATA } from "@/utils/constants";
import { logApiError } from "@/services/formSubmit.service";

type PageEntrySkeleton = {
  contentTypeId: "page";
  fields: {
    slug: string;
    routeName?: string;
  };
};

const SITE_URL = process.env.PREVIEW_SITE_URL ?? METADATA.siteUrl;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const urls: MetadataRoute.Sitemap = [];

  // Home page mapped to root
  urls.push({
    url: `${SITE_URL}/`,
    lastModified: new Date(),
    changeFrequency: "weekly",
    priority: 1,
  });

  try {
    const client = getContentfulClient();
    const entries = await client.getEntries<PageEntrySkeleton>({
      content_type: "page",
      select: ["fields.slug", "fields.routeName"],
      limit: 1000,
    });

    for (const item of entries.items) {
      const slug = item.fields.slug;
      const routeName = item.fields.routeName ?? slug;
      if (!slug) continue;

      const path =
        slug === contentfulConstants.homePageSlug ? "/" : `${routeName}`;

      // Avoid duplicating the root URL
      if (path === "/" && urls.some((u) => u.url === `${SITE_URL}/`)) {
        continue;
      }

      urls.push({
        url: `${SITE_URL}${path}`,
        lastModified: new Date(),
        changeFrequency: "weekly",
        priority: path === "/" ? 1 : 0.7,
      });
    }
  } catch (error) {
    // Log the error but continue to return whatever URLs have been gathered so far
    void logApiError(error, "sitemap generation", { error });
  }

  return urls;
}
