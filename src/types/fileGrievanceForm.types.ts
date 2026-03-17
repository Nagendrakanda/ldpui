import { Document } from "@contentful/rich-text-types";

export type FormField = {
  label: string;
  fieldType?: "textarea" | "text" | "number" | "select" | "checkbox";
  order?: number;
};

export type Action = {
  fields: {
    title: string;
    url?: string;
    type?: string;
  };
};

export type ReviewCard = {
  title?: string;
  subTitle?: Document;
  actions?: Action[];
  fields?: {
    title?: string;
    subTitle?: Document;
    actions?: Action[];
  };
};

export type FormData = Record<string, string | number | boolean | undefined>;

export type ReviewFormModalProps = {
  reviewCard: ReviewCard | null;
  form: FormField[];
  formData: FormData;
  onSubmit: () => void;
  onCancel: () => void;
};
