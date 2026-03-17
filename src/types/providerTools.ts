import { Document } from "@contentful/rich-text-types";
import { ContentfulFormField } from "./dynamicForm.types";

// for SectionLayout9
export interface SectionLayout9Props {
  title?: string;
  description?: Document;
}

// for SectionLayout5
export type ActionButton = {
  title?: string;
  slug?: string;
  url?: string;
  link?: LinkEntry[];
};

export type LinkEntry = {
  fields?: {
    url?: string;
    isInternal?: boolean;
  };
};

export interface ImageField {
  fields?: {
    file?: {
      url?: string;
    };
  };
}

export interface SectionLayout5Data {
  title?: string;
  description?: Document;
  forms?: ContentfulFormField[];
  actions?: { fields: ActionButton }[];
  primaryImage?: ImageField[];
}

export interface RenderActionButtonProps {
  data: SectionLayout5Data;
}
