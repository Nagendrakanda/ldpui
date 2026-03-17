export interface BreadcrumbItem {
  path: string;
  label: string;
}

export interface ContentfulLink {
  fields?: {
    url?: string;
    title?: string;
  };
}

export interface ContentfulBreadcrumbData {
  fields?: {
    links?: ContentfulLink[];
  };
}

export function convertContentfulToBreadcrumbs(
  contentfulData: ContentfulBreadcrumbData | null | undefined
): BreadcrumbItem[] {
  if (
    !contentfulData?.fields?.links ||
    !Array.isArray(contentfulData.fields.links)
  ) {
    return [];
  }

  return contentfulData.fields.links.map((link: ContentfulLink) => ({
    path: link.fields?.url || "",
    label: link.fields?.title || "",
  }));
}
