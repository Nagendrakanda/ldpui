/* eslint-disable @typescript-eslint/no-explicit-any */
import { ButtonEntry } from "./types";
import { Document } from "@contentful/rich-text-types";

export interface CardsWithIconsSectionProps {
  data: {
    title: string;
    subTitle: Document;
    cards: CardCategory[];
    description?: Document;
  };
}
export interface CardsSectionProps {
  data: OralHealthSection;
}

export interface OralHealthEducationPage {
  title: string;
  subTitle: string;
  cards: CardCategory[];
}

export interface ContentfulIcon {
  fields: {
    icon: {
      fields: {
        file: {
          url: string;
        };
      };
    };
  };
}

export interface CardCategory {
  sys: {
    id: string;
  };
  fields: {
    actions: ButtonEntry[];
    subTitle?: Document;
    title: string;
    description: string;
    subcontentForCategories?: SubcontentForCategory[];
    icons: ContentfulIcon[];
  };
}

export interface SubcontentForCategory {
  sys: {
    id: string;
  };
  fields: {
    title: string;
    description: string;
    subcontentCards?: CardSubTopic[];
  };
}

export interface CardSubTopic {
  sys: {
    id: string;
  };
  fields: {
    title: string;
    image?: ContentfulImage[];
    detailPage?: DetailPage;
  };
}

export interface DetailPage {
  sys: {
    id: string;
  };
  fields?: DetailPageFields;
}

export interface DetailPageFields {
  detailTitle: string;
  image?: ContentfulImage[];
  detailBody: DetailBodyItem[];
  source?: string;
  description?: string;
  backButton?: string;
}

export interface DetailBodyItem {
  sys: {
    id: string;
  };
  fields: {
    title: string;
    description: string;
    tip: string;
  };
}

export interface ContentfulImage {
  fields: {
    file: {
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
    };
    title: string;
    description?: string;
  };
}

export interface ImageAsset {
  sys: { id: string };
  fields: {
    file: { url: string };
  };
}

export interface OralHealthSection {
  sys: { id: string };
  title?: string;
  cards: OralHealthCard[];
  sectionBackgroundColor?: string;
}

export interface OralHealthPage {
  title: string;
  subTitle: string | Document;
  sections: OralHealthSection[];
}

export interface OralHealthPage {
  title: string;
  subTitle: string | Document;
  sections: OralHealthSection[];
}
export interface OralHealthEducationPage {
  title: string;
  subTitle: string;
  cards: CardCategory[];
}

export interface OralHealthCardFields {
  title: string;
  slug?: string;
  content?: Document;
  image?: ImageAsset[];
  actions?: ButtonEntry[];
}

export interface OralHealthCard {
  sys: { id: string };
  fields: OralHealthCardFields;
}
export interface ContentWithImageSectionProps {
  data: {
    title: string;
    primaryImage?: Array<{
      fields?: {
        file?: {
          url?: string;
        };
      };
    }>;
    description?: Document;
    cards?: any;
    actions?: Array<{
      fields?: {
        title?: string;
      };
    }>;
  };
}
