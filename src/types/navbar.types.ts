export interface ContentfulFile {
  url: string;
}
// Contentful base types
export interface ContentfulFile {
  url: string;
}

export interface ContentfulAsset {
  fields: {
    file: ContentfulFile;
    title?: string;
    description?: string;
  };
}

export interface ContentfulLink {
  fields: {
    title: string;
    url: string;
    isInternal: boolean;
  };
}

// Desktop navigation types
export interface DesktopMenuItem {
  title: string;
  href: string;
}

// Mobile navigation types
export interface SubMenuItem {
  text: string;
  href: string;
  isInternal: boolean;
}

export interface MobileMenuItem {
  title: string;
  subItems: SubMenuItem[];
}

export interface MobileNavSubItem {
  text: string;
  href: string;
  isInternal: boolean;
}

export interface MobileNavItem {
  text: string;
  href?: string;
  isInternal?: boolean;
  dropDown?: MobileNavSubItem[];
}

export interface MobileNavSection {
  title: string;
  items: MobileNavItem[];
  href: string;
}

export type MobileNavConfig = Record<string, MobileNavSection>;

// Search and button types
export interface SearchData {
  placeholder: string;
  action?: string;
  method?: string;
}

export interface ButtonData {
  title: string;
  link: ContentfulLink[];
  showButtonInMobileView?:boolean;
}

// Main navbar data structure from Contentful
export interface NavbarData {
  fields: {
    headerImg: ContentfulAsset[];
    headerLinks: Array<{
      fields: {
        title: string;
        url: string;
      };
    }>;
    mobileHeaderLinks: Array<{
      fields: {
        title: string;
        links?: ContentfulLink[];
      };
    }>;
    headerForm: Array<{ fields: SearchData }>;
    headerLanguages: string[];
    loginLinks: ContentfulLink[];
    headerButton: Array<{ fields: ButtonData }>;
    icons?: ContentfulAsset[];
      };
  sys?: unknown;
  metadata?: unknown;
}

// Props for NavbarClient component
export interface NavbarClientProps {
  navData: {
    desktopNavData: NavbarData;
    MobileNavData: MobileNavConfig;
  };
  }
