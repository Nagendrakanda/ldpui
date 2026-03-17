import { Document } from "@contentful/rich-text-types";

export interface ContentfulImage {
  fields: {
    title: string;
    file: {
      url: string;
    };
  };
}

export interface IconWrapper {
  fields: {
    icon: ContentfulImage;
  };
}

export interface Action {
  sys: {
    id: string;
  };
  fields: {
    title: string;
    slug?: string;
    url?: string;
  };
}

export interface Card {
  sys: {
    id: string;
  };
  fields: {
    title: string;
    content?: Document;
    actions?: Action[];
    icons?: IconWrapper[];
  };
}

export interface Section {
  sys: {
    id: string;
  };
  fields: {
    title?: string;
    subTitle?:Document;
    slug?: string;
    description?: Document;
    primaryContent?: Document;
    actions?: Action[];
    sections?: Section[];
    cards?: Card[];
  };
}

export interface PrivacyProgramData {
  cards?: Card[];
  sections?: Section[];
}
