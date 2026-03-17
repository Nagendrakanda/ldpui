import { Document } from "@contentful/rich-text-types";
import { CardCategory } from "./cardsWithIconsSection.types";

export interface DownloadUsLink {
  fields?: {
    url?: string;
    isInternal?: boolean;
  };
}

export interface DownloadUsAction {
  sys?: {
    id?: string;
  };
  fields?: {
    title?: string;
    url?: string;
    link?: DownloadUsLink[];
  };
}

export interface DownloadUsImage {
  sys?: {
    id?: string;
  };
  fields?: {
    file?: {
      url?: string;
    };
    title?: string;
    description?: string;
  };
}

export interface DownloadUsLayoutProps {
  data?: {
    title?: string;
    description?: Document;
    primaryImage?: DownloadUsImage[];
    subImages?: DownloadUsImage[];
    actions?: DownloadUsAction[];
    cards?: CardCategory[];
  };
}
