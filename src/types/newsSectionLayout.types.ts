import { Document } from "@contentful/rich-text-types";

export interface IconFile {
  fields: {
    file: { url: string };
  };
}

export interface IconEntry {
  fields: {
    icon: IconFile;
  };
}

export interface ActionFields {
  title: string;
  slug: string;
  icons?: IconEntry[];
}

export interface Action {
  fields: ActionFields;
}

export interface CardImageFields {
  description?: string;
  file: {
    url: string;
  };
}

export interface CardImageEntry {
  fields: CardImageFields;
}

export interface CardFields {
  title?: string;
  subTitle?: Document;
  image?: CardImageEntry[];
}

export interface NewsLetterFields {
  title?: string;
  date?: string;
  category?: string;
  content?: Document;
  slug: string;
}

export interface NewsLetter {
  fields: NewsLetterFields;
}

export interface FormFields {
  placeholder?: string;
}

export interface FormEntry {
  fields: FormFields;
}


export interface ContentfulSysLink {
  sys: {
    type: "Link";
    linkType: string;
    id: string;
  };
}
export interface ContentfulSys {
  id: string;
  type: "Entry";
  createdAt: string;
  updatedAt: string;
  locale?: string;
  revision: number;
  publishedVersion: number;
  space: ContentfulSysLink;
  environment: ContentfulSysLink;
  contentType: ContentfulSysLink;
}


export interface NewsLetterEntry {
  sys: ContentfulSys;
  fields: NewsLetterFields;
}

export interface NewsSectionLayoutProps {
  data: {
    title?: string;
    subTitle?: Document;
    primaryContent?: Document;
    actions?: Action[];
    newsLetters?: NewsLetter[];
    forms?: FormEntry[];
    cards?: {
      fields: CardFields;
    }[];
  };
  newsEntries?: NewsLetterEntry[]; 
}

export type RichTextNode = {
	nodeType?: string;
	value?: string;
	content?: RichTextNode[];
};
