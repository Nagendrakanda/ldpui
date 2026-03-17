export interface IconField {
  url?: string;
  title?: string;
}

export interface ActionField {
  title: string;
  url?: string;
  slug?: string;
  isInternal?: boolean;
  files?:{
    fields: {
      file: {
        url: string;
        fileName: string;
      };
    };
  }
}

export interface CardFields {
  slug?: string;
  title?: string;
  actions?: Array<{
    fields: ActionField;
  }>;
  icons?: Array<{
    fields?: {
      icon?: {
        fields?: {
          file?: {
            url?: string;
          };
          title?: string;
        };
      };
    };
  }>;
}

export interface Card {
  fields: CardFields;
}

export interface SectionLayout34Data {
  cards?: Card[];
  title?: string;
}

export interface NewsLetterProps {
  data: SectionLayout34Data;
}

export interface NewsletterLink {
  label: string;
  url: string;
  isInternal: boolean;
}

export interface NewsletterIcon {
  url?: string;
  title?: string;
}

export interface Newsletter {
  year: string;
  addLink: NewsletterLink[];
  icons: NewsletterIcon[];
}
