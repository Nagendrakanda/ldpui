import { getContentfulClient } from "@/lib/contentfulClient";
import { ContentfulFields, SearchContentResult, SearchFileResult } from "@/types/searchLayout.types";
import { ROUTES, UITexts } from "@/utils/constants";


const textValue = (value: unknown): string => {
  if (typeof value === "string") return value;
  if (typeof value === "number" || typeof value === "boolean") return String(value);
  return "";
};

const normalizeForSearch = (value: unknown): string =>
  textValue(value)
    .toLowerCase()
    .replaceAll(/[^a-z0-9]+/g, " ")
    .replaceAll(/\s+/g, " ")
    .trim();

const tokenizeNormalized = (value: string): string[] =>
  value.split(" ").map((token) => token.trim()).filter(Boolean);

const matchesSearch = (
  text: string,
  rawQuery: string,
  normalizedQuery: string,
): boolean => {
  const loweredText = text.toLowerCase();
  if (loweredText.includes(rawQuery)) return true;

  if (!normalizedQuery) return false;

  const normalizedText = normalizeForSearch(text);
  if (normalizedText.includes(normalizedQuery)) return true;

  const queryTokens = tokenizeNormalized(normalizedQuery);
  if (queryTokens.length < 2) return false;

  const textTokenSet = new Set(tokenizeNormalized(normalizedText));
  return queryTokens.every((token) => textTokenSet.has(token));
};

const extractAllText = (obj: any): string => {
  if (!obj) return "";
  if (typeof obj === "string") return obj;
  
  let text = "";
  if (obj.nodeType === "text" || obj.value) {
    text += obj.value || "";
  }
  
  if (Array.isArray(obj.content)) {
    obj.content.forEach((child: any) => {
      text += " " + extractAllText(child);
    });
  }
  
  if (Array.isArray(obj)) {
    obj.forEach((item) => {
      text += " " + extractAllText(item);
    });
  } else if (typeof obj === "object" && !obj.nodeType) {
    Object.values(obj).forEach(val => {
      if (typeof val === "object" || typeof val === "string") {
        text += " " + extractAllText(val);
      }
    });
  }

  return text;
};

const readFieldText = (value: unknown): string => {
  const plainText = textValue(value).trim();
  return plainText || extractAllText(value).trim();
};

const toPathname = (path: unknown): string => {
  const route = textValue(path).trim();
  if (!route) return "";
  if (route.startsWith("http")) {
    try { return new URL(route).pathname; } catch { return route; }
  }
  return route;
};


const getRouteKey = (path: unknown): string => {
  const p = toPathname(path).toLowerCase().trim();
  if (p === "/" || p === "" || p === "home-page" || p === "homepage") {
    return "homepage";
  }
  return p
    .replace(/[?#].*$/, "")
    .replace(/\/+$/, "")
    .replaceAll(/[-/]/g, "")
    .trim();
};

const isPageSecured = (value: unknown): boolean => {
  if (typeof value === "boolean") return value;
  const normalized = textValue(value).toLowerCase().trim();
  return ["true", "1", "yes"].includes(normalized);
};

export const getSearch = async (keyword: unknown) => {
  const client = getContentfulClient();
  const searchStr = textValue(keyword).trim().toLowerCase();
  const normalizedSearchStr = normalizeForSearch(keyword);
  const newsletterBaseRoute = ROUTES.newsletters;
  
  if (!searchStr) return { content: [], files: [] };

  const [pageEntries, sectionEntries, linkEntries, newsletterEntries] = await Promise.all([
    client.getEntries({
      content_type: "page",
      limit: 1000,
      "fields.isSecured[ne]": true,
    }),
    client.getEntries({
      content_type: "section",
      limit: 1000, 
      "fields.parentRoute[exists]": true,
    }),
    client.getEntries({
      content_type: "link",
      query: searchStr,
      include: 2,
      "fields.files[exists]": true,
    }),
    client.getEntries({
      content_type: "newsLetters",
      limit: 1000,
    }),
  ]);

  const uniqueContentMap = new Map<string, SearchContentResult>();
  const pageByRouteKeyMap = new Map<string, SearchContentResult>();

  const masterPages: SearchContentResult[] = pageEntries.items
    .filter((entry) => {
      const f = (entry.fields || {}) as ContentfulFields;
      return !isPageSecured(f.isSecured ?? (f as any).isSecures);
    })
    .map((entry) => {
      const f = (entry.fields || {}) as ContentfulFields;
      const slug = textValue(f.slug);
      const routeName = textValue((f as any).routeName);
      const preferredRoute = routeName || slug;
      const res: SearchContentResult = {
        type: "page",
        title: textValue(f.title),
        metaDescription: textValue(f.metaDescription),
        metaTitle: textValue(f.metaTitle),
        metaKeywords: textValue(f.metaKeywords),
        slug,
        route: preferredRoute,
      };

      pageByRouteKeyMap.set(getRouteKey(slug), res);
      pageByRouteKeyMap.set(getRouteKey(preferredRoute), res);
      return res;
    });

  masterPages.forEach((page) => {
    const pageText = `${page.title} ${page.metaDescription} ${page.metaTitle} ${page.metaKeywords} ${page.slug}`;
    if (matchesSearch(pageText, searchStr, normalizedSearchStr)) {
      uniqueContentMap.set(getRouteKey(page.route || page.slug), page);
    }
  });


  sectionEntries.items.forEach((entry) => {
    const fields = (entry.fields || {}) as any;
    const parentRoute = textValue(fields.parentRoute);
    

    if (toPathname(parentRoute).toLowerCase().includes(`${UITexts.securedDocuments}`)) return;

    const searchableBlob = [
      fields.title,
      fields.slug,
      fields.description,
      fields.primaryContent,   
      fields.secondaryContent,
      fields.bulletPoints
    ].map(extractAllText).join(" ");

    if (matchesSearch(searchableBlob, searchStr, normalizedSearchStr)) {
      const key = getRouteKey(parentRoute);
      const parentPage = pageByRouteKeyMap.get(key);

      if (parentPage) {
        uniqueContentMap.set(key, parentPage);
      } else if (key && !uniqueContentMap.has(key)) {
        uniqueContentMap.set(key, {
          type: "section",
          title: readFieldText(fields.title),
          metaDescription: "",
          metaTitle: "",
          metaKeywords: "",
          slug: textValue(fields.slug),
          route: parentRoute,
        });
      }
    }
  });

  newsletterEntries.items.forEach((entry) => {
    const fields = (entry.fields || {}) as ContentfulFields;
    const newsletterSlug = textValue(fields.slug).toLowerCase().trim();

    if (!newsletterSlug) {
      return;
    }

    const searchableBlob = [
      fields.title,
      fields.slug,
      (fields as Record<string, unknown>).content,
    ].map(extractAllText).join(" ");

    if (!matchesSearch(searchableBlob, searchStr, normalizedSearchStr)) {
      return;
    }

    const title = readFieldText(fields.title);
    const contentText = readFieldText((fields as Record<string, unknown>).content);
    const description = contentText.length > 220
      ? `${contentText.substring(0, 220)}...`
      : contentText;

    uniqueContentMap.set(`newsletter:${newsletterSlug}`, {
      type: "newsLetters",
      title,
      metaDescription: description,
      metaTitle: title,
      metaKeywords: "",
      slug: newsletterSlug,
      route: `${newsletterBaseRoute}/${newsletterSlug}`,
    });
  });

  // 4. Process Files
  const fileResults: SearchFileResult[] = linkEntries.items
    .map((entry) => {
      const f = (entry.fields || {}) as any;
      const fileData = f.files?.fields?.file;
      return {
        type: "file" as const,
        title: textValue(f.title),
        url: textValue(fileData?.url),
        contentType: textValue(fileData?.contentType),
        fileName: textValue(fileData?.fileName).trim(),
      };
    })
    .filter((f) => !!f.fileName);

  return {
    content: Array.from(uniqueContentMap.values()),
    files: fileResults,
  };
};