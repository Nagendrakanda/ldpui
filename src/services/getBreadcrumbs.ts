"use server";
import { getContentfulClient } from "@/lib/contentfulClient";
import { LANGUAGE_TO_LOCALE } from "@/utils/constants";
import { logApiError } from "@/services/formSubmit.service";

export async function getBreadcrumbs(
  locale: string = LANGUAGE_TO_LOCALE.English,
) {
  try {
    const client = getContentfulClient();
    const entries = await client.getEntries({
      content_type: "breadCrumb",
      "fields.slug": "breadcrumbs",
      include: 5,
      locale,
      limit: 1,
    });

    if (!entries.items.length) return null;
    return entries.items[0];
  } catch (error) {
    void logApiError(error, "getBreadcrumbs", { locale });
    return null;
  }
}
