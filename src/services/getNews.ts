"use server";

import { getContentfulClient } from "@/lib/contentfulClient";
import type { NewsLetterEntry } from "@/types/newsSectionLayout.types";
import { LANGUAGE_TO_LOCALE } from "@/utils/constants";
import { logApiError } from "@/services/formSubmit.service";

export async function getNewsLetters(
  locale: string = LANGUAGE_TO_LOCALE.English,
): Promise<NewsLetterEntry[]> {
  try {
    const client = getContentfulClient();
    const entries = await client.getEntries({
      content_type: "newsLetters",
      order: ["-fields.date"],
      include: 5,
      locale,
    });
    return (entries?.items ?? []) as unknown as NewsLetterEntry[];
  } catch (error) {
    void logApiError(error, "getNewsLetters", { error });
    return [];
  }
}

export async function getNewsBySlug(
  slug: string,
  locale: string = LANGUAGE_TO_LOCALE.English,
): Promise<NewsLetterEntry | null> {
  if (!slug) return null;
  try {
    const client = getContentfulClient();
    const entries = await client.getEntries({
      content_type: "newsLetters",
      "fields.slug": slug,
      limit: 1,
      include: 5,
      locale,
    });
    const [entry] = (entries?.items ?? []) as unknown as NewsLetterEntry[];
    return entry ?? null;
  } catch (error) {
    void logApiError(error, "getNewsBySlug", { error, slug });
    return null;
  }
}
