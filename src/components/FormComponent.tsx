"use client";
import React, { useState, useMemo, useEffect, useRef } from "react";
import {
  documentToReactComponents,
  Options,
} from "@contentful/rich-text-react-renderer";
import { BLOCKS, INLINES } from "@contentful/rich-text-types";
import Link from "next/link";
import InputField from "./InputField";
import {
  getColSize,
  isFormValid,
  toSnakeCase,
  getTodayDate,
  getDeviceType,
  getSourceChannel,
} from "@/utils/commonHelper";
import "@/styles/DynamicForm.css";
import {
  ContentfulFormField,
  FormComponentData,
  FormComponentProps,
  FormSectionFields,
} from "@/types/dynamicForm.types";

import SuccessMessageCard from "@/components/common/SuccessMessageCard";
import Image from "next/image";
import { SIZE, UITexts, CONTENTFUL_ENDPOINTS } from "@/utils/constants";
import { callSubmitAPI } from "@/services/formSubmit.service";

function getFirstAndLastSegment(urlPath: string): string {
  const cleanPath = urlPath.split(/[?#]/)[0];
  const segments = cleanPath.split("/").filter(Boolean);
  if (segments.length === 0) return "";
  if (segments.length === 1) return segments[0];
  return `${segments[0]}-${segments.at(-1)}`;
}

export function getRequiredApiUrl(data: FormComponentData): string {
  const sectionWithAction = data?.sections?.find(
    (section) =>
      (section?.fields?.actions?.[0]?.fields?.link?.[0]?.fields?.url ?? "")
        .length > 0,
  );
  const url =
    sectionWithAction?.fields?.actions?.[0]?.fields?.link?.[0]?.fields?.url;
  return url || "";
}

const options: Options = {
  renderNode: {
    [BLOCKS.HEADING_3]: (node, children) => (
      <p className="customh3 mb-3 text-primary">{children}</p>
    ),
    [BLOCKS.PARAGRAPH]: (node) => {
      const raw = node.content
        .map((child: { value?: string }) => child?.value || "")
        .join("");
      return <p className="mt-2 mt-md-0 mb-4 text-body form-subtitle">{raw}</p>;
    },
    [BLOCKS.OL_LIST]: (node, children) => (
      <ol className="list-decimal list-inside [&>li]:m-0 [&>li]:p-0 [&>li]:mb-[0px]">
        {children}
      </ol>
    ),
    [BLOCKS.LIST_ITEM]: (node, children) => (
      <li className="m-0 p-0">{children}</li>
    ),
    [INLINES.HYPERLINK]: (node, children) => {
      const url = node.data.uri;
      return (
        <Link href={url} target="_blank" rel={UITexts.noopenerNoreferrer}>
          {children}
        </Link>
      );
    },
    [UITexts.embeddedEntryInline]: (node) => {
      const fields = node.data.target?.fields;
      if (!fields) return null;
      const iconUrl = fields?.icon?.fields?.file?.url;
      const iconAlt = fields?.icon?.fields?.title || "icon";
      return (
        <span className="d-inline-flex align-items-center">
          {iconUrl && (
            <Image
              src={iconUrl}
              alt={iconAlt}
              className="me-1 align-middle"
              width={SIZE.twentyFive}
              height={SIZE.twentyFive}
            />
          )}
        </span>
      );
    },
  },
};

export default function FormComponent({
  data,
  onRequestReview,
  onFinalSubmit,
}: Readonly<FormComponentProps>) {
  const [formData, setFormData] = useState<Record<string, string>>({});
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [resetKey, setResetKey] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitSuccess, setSubmitSuccess] = useState(false);
  const successCardRef = useRef<HTMLDivElement | null>(null);
  const resetBtnRef = React.useRef<HTMLButtonElement>(null);
  const [isDirty, setIsDirty] = useState(false);

  const formSections = useMemo<FormSectionFields[]>(() => {
    return (data.sections ?? []).map((section) => section?.fields ?? {});
  }, [data.sections]);

  const formSection = useMemo<FormSectionFields>(() => {
    return formSections[0] ?? {};
  }, [formSections]);

  const formFields = useMemo<ContentfulFormField[]>(() => {
    return formSections.flatMap((section) => section.forms ?? []);
  }, [formSections]);

  useEffect(() => {
    const dateFields = formFields.filter(
      (field) =>
        field.fields.fieldType === UITexts.Date &&
        field.fields.helperText === UITexts.todaysDate,
    );
    if (dateFields.length === 0) return;
    setFormData((prev) => {
      const next = { ...prev };
      dateFields.forEach((dateField) => {
        const label = dateField.fields.label;
        if (!label) return;
        const fieldKey = toSnakeCase(label);
        next[fieldKey] = getTodayDate();
      });
      return next;
    });
  }, [formFields]);
  useEffect(() => {
    if (
      submitSuccess &&
      successCardRef.current &&
      typeof successCardRef.current.scrollIntoView === "function"
    ) {
      successCardRef.current.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    }
  }, [submitSuccess]);

  // Get the current path from the browser (window.location.pathname is not available in SSR, but this is a client component)
  let currentPath = "";
  if (globalThis.window !== undefined) {
    currentPath = globalThis.window.location.pathname;
  }
  const slug = getFirstAndLastSegment(currentPath);

  const cards = useMemo(() => {
    return formSections.flatMap((section) => section.cards ?? []);
  }, [formSections]);

  function handleFieldChange(fieldKey: string, value: string, error: string) {
    setFormData((prev) => ({ ...prev, [fieldKey]: value }));
    const isTodayField = todayDateFieldKeys.includes(fieldKey);
    if (!isTodayField) {
      setIsDirty(true);
    }

    setFormErrors((prev) => {
      const newErrors = { ...prev };
      if (error) newErrors[fieldKey] = error;
      else if (value.trim()) delete newErrors[fieldKey];
      return newErrors;
    });
  }

  const hasTodayDateField = useMemo(() => {
    return formFields.some(
      (field) =>
        field.fields.fieldType === UITexts.Date &&
        field.fields.helperText === UITexts.todaysDate,
    );
  }, [formFields]);

  const todayDateFieldKeys = useMemo(() => {
    return formFields
      .filter(
        (field) =>
          field.fields.fieldType === UITexts.Date &&
          field.fields.helperText === UITexts.todaysDate,
      )
      .map((field) =>
        toSnakeCase(
          field.fields.label ?? field.fields.safeLabel ?? field.sys.id,
        ),
      );
  }, [formFields]);

  function handleSubmit(e: React.SyntheticEvent<HTMLFormElement>) {
    e.preventDefault();
    const errors: Record<string, string> = {};
    formFields.forEach((f: ContentfulFormField) => {
      const fieldKey = toSnakeCase(
        f.fields.label ?? f.fields.safeLabel ?? f.sys.id,
      );
      if (f.fields.required && !formData[fieldKey]) {
        errors[fieldKey] = UITexts.requiredError;
      }
    });
    setFormErrors(errors);
    if (Object.keys(errors).length > 0) return;
    if (enableReview && onRequestReview) {
      onRequestReview();
      return;
    }

    submitFinal();
  }
  const apiUrl = getRequiredApiUrl(data) || CONTENTFUL_ENDPOINTS.postForm;

  async function submitFinal() {
    setIsSubmitting(true);
    setSubmitSuccess(false);

    const deviceType = getDeviceType();
    const sourceChannel = getSourceChannel(deviceType);

    const payload = {
      slug: slug,
      formType: slug,
      sourceChannel,
      deviceType,
      formDataJson: JSON.stringify(formData),
      apiurl: apiUrl,
    };
    const dateFieldKey = formFields
      .filter(
        (field) =>
          field.fields.fieldType === UITexts.Date &&
          field.fields.helperText === UITexts.todaysDate,
      )
      .map((field) => field.fields.label)
      .filter((label): label is string => Boolean(label))
      .map((label) => toSnakeCase(label));

    try {
      await callSubmitAPI(payload);

      // Success - reset form
      setFormData((prev) => {
        const newData: Record<string, string> = {};
        dateFieldKey.forEach((key) => {
          newData[key] = prev[key];
        });
        return newData;
      });
      setFormErrors({});
      handleReset();
      setSubmitSuccess(true);
      onFinalSubmit?.();

      // Clear success message after 5 seconds
      setTimeout(() => setSubmitSuccess(false), 5000);
    } catch (error) {
      setFormErrors({
        api:
          error instanceof Error
            ? error.message
            : UITexts.formSubmitFailureText,
      });
    } finally {
      setIsSubmitting(false);
    }
  }

  function handleReset() {
    // Keep today's date field, clear only other fields
    const dateFieldKey = formFields
      .filter(
        (field) =>
          field.fields.fieldType === UITexts.Date &&
          field.fields.helperText === UITexts.todaysDate,
      )
      .map((field) => field.fields.label)
      .filter((label): label is string => Boolean(label))
      .map((label) => toSnakeCase(label));

    setFormData((prev) => {
      const newData: Record<string, string> = {};
      dateFieldKey.forEach((key) => {
        newData[key] = prev[key];
      });
      return newData;
    });
    setIsDirty(false);
    setFormErrors({});
    setResetKey((k) => k + 1);
    requestAnimationFrame(() => {
      resetBtnRef.current?.blur();
    });
  }

  const sectionWithActions =
    formSections.find((section) => (section.actions?.length ?? 0) > 0) ??
    formSection;
  const submitButton = sectionWithActions.actions?.[0];
  const resetButton = sectionWithActions.actions?.[1];
  const reviewCard =
    cards.find(
      (c) => Array.isArray(c.fields?.actions) && c.fields.actions.length > 0,
    ) ?? null;
  const enableReview = Boolean(reviewCard);

  if (!formFields.length) {
    return null;
  }

  const submitCard = cards[0]?.fields;
  const successIcon = submitCard?.icons?.[0]?.fields?.icon?.fields;

  return (
    <>
      {submitSuccess && submitCard && (
        <SuccessMessageCard
          ref={successCardRef}
          title={submitCard.title}
          subTitle={submitCard.content}
          iconUrl={successIcon?.file.url}
          iconTitle={successIcon?.title ?? null}
          onClose={() => setSubmitSuccess(false)}
        />
      )}
      <div
        className={`rounded-4 form-section ${hasTodayDateField ? "col-12 col-lg-9" : "col-12"}`}
      >
        {formSections.map((section, sectionIndex) => (
          <div key={`${section?.title}-${sectionIndex}`}>
            {section?.title && (
              <p className="customh3 mb-3 text-primary ">{section?.title}</p>
            )}
            {section.subTitle && (
              <div className="mb-0 fw-semibold">
                {documentToReactComponents(section.subTitle, options)}
              </div>
            )}
            {section.description && (
              <div className="mb-0 description">
                {documentToReactComponents(section.description, options)}
              </div>
            )}
            <div className="row">
              {(() => {
                const sortedFields = (section.forms ?? []).toSorted(
                  (a, b) => (a.fields.order || 0) - (b.fields.order || 0),
                );
                let radioQuestionCounter = 0;
                return sortedFields.map((field: ContentfulFormField) => {
                  const isRadioQuestion =
                    field.fields.fieldType?.trim().toLowerCase() === "radio";
                  const radioQuestionNumber = isRadioQuestion
                    ? ++radioQuestionCounter
                    : undefined;
                  const colSize = getColSize(field?.fields?.width);
                  if (
                    field.fields.fieldType === UITexts.Date &&
                    field.fields.helperText === UITexts.todaysDate
                  ) {
                    return (
                      <div className="col-12 mb-3" key={field.sys.id}>
                        <div className="row">
                          <div className="">
                            <label
                              className="mb-2 desktop-ellipsis field-title"
                              data-bs-toggle="tooltip"
                              data-bs-placement="top"
                              title={field.fields.label}
                            >
                              {field.fields.label}
                            </label>
                            <input
                              type="text"
                              className={`form-control bg-red border border-secondary text-date input-field-style`}
                              value={
                                formData[
                                  toSnakeCase(
                                    field.fields.label ??
                                      field.fields.safeLabel ??
                                      field.sys.id,
                                  )
                                ] || ""
                              }
                              readOnly
                              aria-readonly="true"
                            />
                          </div>
                        </div>
                      </div>
                    );
                  }
                  return (
                    <div className={colSize} key={field.sys.id}>
                      <InputField
                        key={`${field.sys.id}-${resetKey}`}
                        field={field.fields}
                        value={
                          formData[
                            toSnakeCase(
                              field.fields.label ??
                                field.fields.safeLabel ??
                                field.sys.id,
                            )
                          ] || ""
                        }
                        onChange={(val, err) =>
                          handleFieldChange(
                            toSnakeCase(
                              field.fields.label ??
                                field.fields.safeLabel ??
                                field.sys.id,
                            ),
                            val,
                            err,
                          )
                        }
                        radioQuestionNumber={radioQuestionNumber}
                      />
                    </div>
                  );
                });
              })()}
            </div>
            {section.secondaryContent && (
              <div className="mb-3 text-muted">
                {documentToReactComponents(section.secondaryContent, options)}
              </div>
            )}
          </div>
        ))}

        {formSections.length > 1 && <hr className="mt-1 mb-4" />}
        <form onSubmit={handleSubmit}>
          {formErrors.api && (
            <div className="alert alert-danger mb-3" role="alert">
              {formErrors.api}
            </div>
          )}
          <div className="mt-3 d-flex flex-wrap gap-4 form-actions">
            <button
              type="submit"
              disabled={
                !isFormValid({ forms: formFields }, formData, formErrors) ||
                isSubmitting
              }
              className="btn px-4 px-md-4 rounded-5 submit-btn app-btn"
            >
              {isSubmitting ? UITexts.submitting : submitButton?.fields?.title}
            </button>
            {resetButton && (
              <button
                ref={resetBtnRef}
                type="button"
                disabled={!isDirty}
                onClick={handleReset}
                className="btn app-btn app-btn--outline reset-btn px-3 px-md-4 rounded-5 min-text"
              >
                {resetButton.fields.title}
              </button>
            )}
          </div>
        </form>
      </div>
    </>
  );
}
