export interface NavLink {
  text: string;
  href: string;
  slug?: string;
  linkedFormSlug?: string;
  isInternal?: boolean;
}

export interface NavItem {
  text: string;
  href?: string;
  slug?: string;
  linkedFormSlug?: string;
  dropDown?: NavLink[];
  isInternal?: boolean;
}

export interface NavSection {
  title: string;
  items?: NavItem[];
  subNavbarAlignment?: "Left" | "Center" | "Right";
}

export type SubNavDynamic = Record<string, NavSection>;

export interface SubNavEntryFields {
  title?: string;
  url?: string;
  linkedFormSlug?: string;
  isInternal?: boolean;
  links?: SubNavContentfulEntry[];
  slug?: string;
  subNavbarAlignment?: "Left" | "Center" | "Right";
}

export interface SubNavContentfulEntry {
  fields: SubNavEntryFields;
}

// Convert "members-navigation" → "membersNavigation"
export function camelCaseSlug(slug: string): string {
  return slug
    .toLowerCase()
    .replaceAll(/-([a-z])/g, (_, char) => char.toUpperCase());
}

function convertNavLink(entry: SubNavContentfulEntry): NavLink {
  const { fields } = entry;
  return {
    text: fields.title || "",
    href: fields.url?.trim() || "/",
    slug: fields.slug?.trim() || "",
    isInternal: fields.isInternal ?? true,
  };
}

function convertNavItem(entry: SubNavContentfulEntry): NavItem {
  const { fields } = entry;
  const isDropdown = fields?.links && fields?.links?.length > 0;

  if (isDropdown) {
    return {
      text: fields?.title || "",
      dropDown: fields?.links?.map((link) => convertNavLink(link)) ?? [],
      isInternal: true,
    };
  }

  return {
    text: fields?.title || "",
    href: fields?.url?.trim() || "",
    slug: fields?.slug?.trim() || "",
    linkedFormSlug: fields?.linkedFormSlug,
    isInternal: fields?.isInternal ?? true,
  };
}

function convertNavSection(entry: SubNavContentfulEntry): NavSection {
  const { fields } = entry;
  return {
    title: fields?.title || "",
    items: fields?.links ? fields.links.map((i) => convertNavItem(i)) : [],
    subNavbarAlignment: fields?.subNavbarAlignment,
  };
}

// MAIN FUNCTION - DYNAMIC
export async function getSubNavConfig(
  locale: string = "en-US",
): Promise<SubNavDynamic> {
  const { getSubNavbar } = await import("@/services/getSubNavbar");
  const data = await getSubNavbar(locale);

  const dynamicNav: SubNavDynamic = {};

  if (data?.fields.links && Array.isArray(data.fields.links)) {
    (data.fields.links as SubNavContentfulEntry[]).forEach((section) => {
      const slug = section?.fields?.slug;
      if (!slug) return;

      const dynamicKey = camelCaseSlug(slug);
      dynamicNav[dynamicKey] = convertNavSection(section);
    });
  }

  return dynamicNav;
}

export function convertSubNavEntryToConfig(
  entry: { fields?: { links?: SubNavContentfulEntry[] } } | null | undefined,
): SubNavDynamic {
  const dynamicNav: SubNavDynamic = {};
  const links = entry?.fields?.links;

  if (!links || !Array.isArray(links)) {
    return dynamicNav;
  }

  links.forEach((section) => {
    const slug = section?.fields?.slug;
    if (!slug) return;

    const dynamicKey = camelCaseSlug(slug);
    dynamicNav[dynamicKey] = convertNavSection(section);
  });

  return dynamicNav;
}

export const __testables = {
  camelCaseSlug,
  convertNavLink,
  convertNavItem,
  convertNavSection,
};
