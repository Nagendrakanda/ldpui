import { Document } from "@contentful/rich-text-types";

interface ImageFile {
  url?: string;
}

interface ImageFields {
  file?: ImageFile;
  title?: string;
  description?: string;
}

interface ContentfulImage {
  fields?: ImageFields;
}

interface IconFields {
  icon?: ContentfulImage;
}

interface CardIcon {
  fields?: IconFields;
}

interface CardFields {
  title?: string;
  content?: Document;
  icons?: CardIcon[];
}

interface TeledentistryCard {
  fields?: CardFields;
}

interface ActionLinkFields {
  url?: string;
  isInternal?: boolean;
}

interface ActionFields {
  title?: string;
  link?: Array<{
    fields?: ActionLinkFields;
  }>;
}

interface ContentfulAction {
  fields?: ActionFields;
}

export interface TeledentistryData {
  title?: string;
  description?: Document;
  cards?: TeledentistryCard[];
  actions?: ContentfulAction[];
}

export interface TeledentistryProps {
  data?: TeledentistryData;
}
