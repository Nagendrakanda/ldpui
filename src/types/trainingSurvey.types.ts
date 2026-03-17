import { Document } from "@contentful/rich-text-types";
import { ContentfulCard } from "./dynamicForm.types";

export type FieldType = "Radio" | "Textarea" | "Text" | "Email" | "Select";

export interface FormField {
  label: string;
  required?: boolean;
  fieldType: FieldType;
  options?: string[];
  order: number;
  placeholder?: string;
}

export interface FormEntry {
  fields: FormField;
}

export interface ActionFields {
  slug: string;
  title: string;
  url?: string;
}

export interface ActionEntry {
  fields: ActionFields;
}

export interface TrainingSurveyData {
  slug: string;
  title?: string;
  subTitle?: Document;
  forms?: FormEntry[];
  actions?: ActionEntry[];
  cards?: ContentfulCard[];
}

export interface TrainingSurveyProps {
  data: TrainingSurveyData;
}
