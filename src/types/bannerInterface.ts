import { Document } from "@contentful/rich-text-types";

interface BecomeProviderLinkFields {
  title: string;
  url: string;
  isInternal: boolean;
}

interface BecomeProviderButtonFields {
  title: string;
  link: {
    fields: BecomeProviderLinkFields;
  }[];
}

interface BecomeProviderImageFields {
  title?: string;
  file: {
    url: string;
  };
}

interface BecomeProviderData {
  title: string;
  description: Document;
  bulletPoints: string[];
  actions: {
    fields: BecomeProviderButtonFields;
  }[];
  primaryImage: {
    fields: BecomeProviderImageFields;
  }[];
}

export interface BecomeProviderProps {
  data?: BecomeProviderData;
}

export interface DynamicStyles {
  backgroundColor?: string;
  headerColor?: string;
  headerText?: string;
  contentColor?: string;
  textColor?: string;
  imagePosition?: string;
  width?: string;
  height?: string;
  mobileWidth?: string;
  mobileHeight?: string;
  gradient?: string;
  imageDesktopHeight?: string;
  imageContainerPosition?: string;
}

export interface ThemeFields {
  dynamicStyles?: DynamicStyles;
  name?: string;
}

export interface ContentfulTheme {
  fields: ThemeFields;
}

export interface ContentfulImage {
  fields: {
    title: string;
    file: {
      url: string;
    };
  };
}

interface CardFields {
  title?: string;
  subTitle?: Document;
}

export interface CertificatesProps {
  data?: {
    title?: string;
    primaryImage?: ContentfulImage[];
    cards?: {
      fields: CardFields;
    }[];
    theme?: ContentfulTheme[];
  };
}

export interface ActionFields {
  title?: string;
  type?: string;
  url: string;
  isInternal?: boolean;
  icons?: {
    fields: {
      icon: { fields: { file: { url: string }; description?: string } };
    };
  }[];
}

interface NewsCardFields {
  title?: string;
  date?: string | null;
  slug?: string;
  actions?: {
    fields: ActionFields;
  }[];
  DynamicStyles?: DynamicStyles;
}

interface NewsEntry {
  fields: NewsCardFields;
}

export interface NewsLetterFields {
  title?: string;
  date?: string;
  slug?: string;
  actions?: {
    fields: ActionFields;
  }[];
  content?: Document;
  category?: string;
}

export interface NewsLetter {
  fields: NewsLetterFields;
}
export interface LatestNewsProps {
  data?: {
    title?: string;
    description?: Document;
    actions?: {
      fields: ActionFields;
    }[];
    newsLetters?: NewsEntry[];
  };
  newsLetters?: NewsLetter[];
}
