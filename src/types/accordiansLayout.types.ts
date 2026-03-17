import { Document } from "@contentful/rich-text-types";

export interface IconFile {
  url: string;
}

export interface IconFields {
  slug?: string;
  icon?: {
    fields?: {
      file?: IconFile;
    };
  };
}

export interface Icon {
  fields: IconFields;
}

export interface LinkFields {
  url: string;
}

export interface Link {
  fields: LinkFields;
}

export interface ActionFields {
  title: string;
  url?: string;
  isInternal?: boolean;
  link?: Link[];
  icons?: Icon[];
  files?: {
    fields: {
      file: {
        url: string;
        fileName: string;
        contentType?: string;
      };
    };
  };
}

export interface Action {
  fields: ActionFields;
}

export interface AccordionFields {
  title: string;
  description?: Document;
  actions?: Action[];
  cardContent?: Card[];
}

export interface Accordion {
  fields: AccordionFields;
}

export interface SectionFields {
  title?: string;
  accordians?: Accordion[];
  icons?: Icon[];
  forms: Form[];
}

export interface Section {
  fields: SectionFields;
}

export interface FormFields {
  label: string;
  options: string[];
}

export interface Form {
  fields: FormFields;
}

export interface CardFields {
  slug?: string;
  title?: string;
  icons?: Icon[];
  actions?: Action[];
  accordians?: Accordion[];
  content?: Document;
}

export interface Card {
  fields: CardFields;
}

export interface AccordiansLayoutData {
  sections?: Section[];
  forms?: Form[];
  icons?: Icon[];
  cards?: Card[];
}

export interface AccordiansLayoutProps {
  data: AccordiansLayoutData;
}
