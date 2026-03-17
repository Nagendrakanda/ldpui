import { Document } from "@contentful/rich-text-types";

export interface ContentfulFile {
  url: string;
  details?: {
    size: number;
    image?: {
      width: number;
      height: number;
    };
  };
  fileName?: string;
  contentType?: string;
}

export interface ContentfulAsset {
  fields: {
    title?: string;
    description?: string;
    file: ContentfulFile;
  };
}

export interface Icon {
  fields: {
    icon: ContentfulAsset;
  };
}

export interface SectionLink {
  fields: {
    title: string;
    subTitle?: string;
    url: string;
    image?: ContentfulAsset;
    icons?: Icon[];
  };
}

export interface LinkSection {
  fields: {
    title: string;
    slug: string;
    description?: string | Document;
    links?: SectionLink[];
  };
}

export interface SectionLayout6Data {
  title?: string;
  subTitle?: string | Document;
  linkSection?: LinkSection[];
  icons?: Icon[];
}

export interface PartnerSitesLayoutProps {
  data: SectionLayout6Data;
}