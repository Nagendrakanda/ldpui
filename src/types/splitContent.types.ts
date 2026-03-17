import { Document } from "@contentful/rich-text-types";

export interface LinkFields {
  url: string;
  isInternal?: boolean;
}

export interface LinkEntry {
  fields: LinkFields;
}

export interface ActionFields {
  title: string;
  url?: string;
  slug?: string;
  link?: {
    fields: LinkFields;
  }[];
  icon?: {
    fields: {
      file: {
        url: string;
      };
    };
  };
   files?: {
    fields: {
      file: {
        url: string;
        contentType?: string;
      };
    };
  };
}

export interface LinkFields {
  //   url?: string;
  slug?: string;
  title?: string;
  isInternal?: boolean;
}

export interface PrimaryImage {
  fields: {
    file: {
      url: string;
    };
    title?: string;
    description?: string;
  };
}
export interface Action {
  fields: ActionFields;
}

export interface CardFields {
  title: string;
  subTitle: Document;
  actions?: Action[];
}

export interface Card {
  fields: CardFields;
}

export interface SectionLayout3Data {
  title: string;
  description: Document;
  actions?: Action[];
  cards?: Card[];
  primaryImage?: PrimaryImage[];
}
export interface SplitContentLayoutProps {
  data: SectionLayout3Data;
}
