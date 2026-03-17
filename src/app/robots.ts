export const dynamic = "force-dynamic";
import { METADATA } from "@/utils/constants";
import type { MetadataRoute } from "next";

const SITE_URL = process.env.PREVIEW_SITE_URL ?? METADATA.siteUrl;

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
    },
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
