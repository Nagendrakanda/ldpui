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
    slug: string;
    icon: ContentfulAsset;
  };
}

export interface SysMetadata {
  id: string;
  type?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface Action {
  fields: {
    slug?: string;
    title: string;
  };
}

export interface PdfAction {
  sys: SysMetadata;
  fields: {
    slug: string;
    title: string;
    link?: {
      fields: {
        url?: string;
        files?: {
          fields: {
            file?: ContentfulFile;
          };
        };
      };
    }[];
  };
}

export interface BulletPoint {
  content: string;
}

export interface Card {
  sys: SysMetadata;
  fields: {
    title?: string;
    subTitle?: Document;
    bulletPoints?: string[];
    content?: Document;
    icons?: Icon[];
  };
}

export interface Accordion {
  sys: SysMetadata;
  fields: {
    title: string;
    description: Document;
    actions?: PdfAction[];
  };
}

export interface SectionCard {
  sys: SysMetadata;
  fields: {
    title?: string;
    content?: Document;
    icons?: Icon[];
  };
}

export interface Section {
  sys: SysMetadata;
  fields: {
    cards?: SectionCard[];
  };
}

export interface AccordiansAndCardsLayoutData {
  title?: string;
  subTitle?: string | Document;
  description?: string | Document;
  primaryContent?: Document;
  secondaryContent?: Document;
  cards?: Card[];
  accordians?: Accordion[];
  actions?: Action[];
  pdfActions?: PdfAction[];
  icons?: Icon[];
  sections?: Section[];
}

export interface AccordiansAndCardsLayoutProps {
  data: AccordiansAndCardsLayoutData;
}
