
import { getContentfulClient } from "@/lib/contentfulClient";
import { logApiError } from "@/services/formSubmit.service";

export async function getSecureDocumentBySlug(slug: string) {
    try {
    const client = getContentfulClient();
    const entries = await client.getEntries({
      content_type: "secureDocuments",
      limit: 1,
      include: 5,
      "fields.slug": slug,
    });

    return entries.items[0] ?? null;
  } catch (error) {
    void logApiError(error, "getSecureDocumentBySlug", { slug });
    return null;
  }
}


export async function getSecureDocumentSlugByPassword(
  password: string,
): Promise<{ slug: string | null; parentRoute: string | null } | null> {
   if (!password.trim()) {
    return null;
  }

  try {
    const client = getContentfulClient();
    const entries = await client.getEntries({
      content_type: "secureDocuments",
      limit: 1,
      "fields.password": password.trim(),
    });

    const entry = entries.items[0] as any;
    const parentRoute = entry?.fields?.parentRoute as string | undefined;

   return { slug: null, parentRoute: parentRoute ?? null };
  } catch (error) {
    void logApiError(error, "getSecureDocumentSlugByPassword", {
      passwordLength: password.length,
    });
    return null;
  }
}
