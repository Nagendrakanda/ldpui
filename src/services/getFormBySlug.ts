/* eslint-disable @typescript-eslint/no-explicit-any */
import { getContentfulClient } from "@/lib/contentfulClient";
import { LANGUAGE_TO_LOCALE } from "@/utils/constants";
import { logApiError } from "./formSubmit.service";

export interface FormField {
  fieldId: string;
  label: string;
  fieldType: string;
  placeholder?: string;
  options?: string[];
  required: boolean;
  column?: number;
  width: string;
  order?: number;
  helperText?: string;
}

export interface FormEntry {
  title: string;
  slug: string;
  description?: any;
  backendApi?: string;
  rightSection?: any;
  formFields: FormField[];
}

export async function getFormBySlug(
  slug: string,
  locale: string = LANGUAGE_TO_LOCALE.English,
): Promise<FormEntry | null> {
  try {
    const client = getContentfulClient();
    const response = await client.getEntries({
      content_type: "form",
      "fields.slug": slug,
      include: 5,
      limit: 1,
      locale,
    });

    if (!response.items.length) return null;

    const entry = response.items[0];
    const fields = entry.fields;

    return {
      title: typeof fields.title === "string" ? fields.title : "",
      slug: typeof fields.slug === "string" ? fields.slug : "",
      description: fields.description || undefined,
      backendApi:
        typeof fields.backendApi === "string" ? fields.backendApi : undefined,
      rightSection: fields.rightSection || null,

      formFields: Array.isArray(fields.formFields)
        ? fields.formFields.map((f: any) => ({
            label: f.fields.label,
            fieldId: f.fields.fieldId || f.fields.label?.toLowerCase(),
            fieldType: f.fields.fieldType || "text",
            placeholder: f.fields.placeholder,
            required: f.fields.required ?? false,
            column: f.fields.column ?? 1,
            width: f.fields.width,
            options: f.fields.options || [],
            order: f.fields.order || 0,
            helperText: f.fields.helperText || "",
          }))
        : [],
    };
  } catch (err) {
    void logApiError(err, "getFormBySlug", { err, slug, locale });
    return null;
  }
}
