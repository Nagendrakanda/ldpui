import { Document } from "@contentful/rich-text-types";

//sectionLayout32
export interface Actions {
  fields: {
    url?: string;
  };
}

export interface SectionLayout32Data {
  subTitle: Document;
  description: Document;
  secondaryImage: ContentfulAsset[];
  actions?: Actions[];
}

export interface VideoLayoutProps {
  data: SectionLayout32Data;
}

//sectionLayout33
// Contentful Asset (for images)
interface ContentfulAssetFile {
  url: string;
  details: {
    size: number;
    image?: {
      width: number;
      height: number;
    };
  };
  fileName: string;
  contentType: string;
}

interface ContentfulAsset {
  sys: {
    id: string;
    type: string;
  };
  fields: {
    title: string;
    description?: string;
    file: ContentfulAssetFile;
  };
}

// Card type
interface CardFields {
  title: string;
  content: Document;
}

interface Card {
  sys: {
    id: string;
    type: string;
  };
  fields: CardFields;
}

// Main data structure for SectionLayout33
export interface SectionLayout33Data {
  title: string;
  description?: Document;
  primaryImage?: ContentfulAsset[];
  secondaryImage?: ContentfulAsset[];
  primaryContent?: Document;
  secondaryContent?: Document;
  cards?: Card[];
}

export interface BrushRibbonLayoutProps {
  data: SectionLayout33Data;
}
