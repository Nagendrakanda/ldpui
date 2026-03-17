import type { Document } from "@contentful/rich-text-types";
 
export interface ContentfulFile {
  url?: string;
  details?: {
    image?: {
      width?: number;
      height?: number;
    };
  };
  fileName?: string;
  contentType?: string;
}
 
export interface ContentfulAsset {
  fields: {
    title?: string;
    description?: string;
    file?: ContentfulFile;
  };
}
 
export interface ContentfulLinkFields {
  url?: string;
  title?: string;
  isInternal?: boolean;
}
 
export interface ContentfulLink {
  fields: ContentfulLinkFields;
}
 
export interface ContentfulActionFields {
  title?: string;
  isInternal?: boolean;
  slug?: string;
  url?: string;
  link?: ContentfulLink[];
}
 
export interface ContentfulAction {
  fields: ContentfulActionFields;
}
 
export interface ContentfulCardFields {
  title?: string;
  subTitle?: Document;
  description?: Document;
  icons?: { fields?: { icon?: ContentfulAsset } }[];
  image?: ContentfulAsset[];
  actions?: ContentfulAction[];
}
 
export interface ContentfulCard {
  sys?: { id?: string };
  fields: ContentfulCardFields;
}
 
export interface StateSiteSectionData {
  slug?: string;
  title?: string;
  subTitle?: Document;
  description?: Document;
  primaryContent?: Document;
  secondaryContent?: Document;
  cards?: ContentfulCard[];
  sectionBackgroundColor?: string;
}
 
export interface StateSiteSectionProps {
  data?: StateSiteSectionData;
}
 
 
