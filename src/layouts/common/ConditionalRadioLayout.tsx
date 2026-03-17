import { useEffect, useRef } from "react";
import { documentToReactComponents } from "@contentful/rich-text-react-renderer";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faChevronDown } from "@fortawesome/free-solid-svg-icons";
import {
  ConditionalRadioLayoutProps,
  Form,
  SubSection,
  FormField,
} from "@/types/survey.types";
import "@/styles/Survey.css";
import { UITexts } from "@/utils/constants";

export default function ConditionalRadioLayout({
  currentStep,
  formData,
  handleChange,
  openDropdowns,
  toggleDropdown,
  closeDropdown,
  renderButton = null,
}: Readonly<ConditionalRadioLayoutProps>) {
  const dropdownRefs = useRef<{ [key: string]: HTMLDivElement | null }>({});
  const normalizeInputValue = (value: unknown): string => {
    if (Array.isArray(value)) return value.join(", ");
    if (typeof value === "string") return value;
    return "";
  };

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as HTMLElement;

      if (!openDropdowns) return;

      Object.entries(openDropdowns).forEach(([fieldSlug, isOpen]) => {
        if (isOpen && dropdownRefs.current[fieldSlug]) {
          if (!dropdownRefs.current[fieldSlug]?.contains(target)) {
            closeDropdown(fieldSlug);
          }
        }
      });
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [openDropdowns, closeDropdown]);

  // Helper functions to reduce nesting
  const isYesNoQuestion = (field: FormField) =>
    field.fieldType === "Select" &&
    field.options?.length === 2 &&
    field.options.includes("Yes") &&
    field.options.includes("No");

  const isDropdownQuestion = (field: FormField) =>
    field.fieldType === "Select" && field.options && field.options.length > 2;

  const findTriggerField = (forms: Form[]) =>
    forms?.find((f: Form) => isYesNoQuestion(f.fields));

  const shouldShowDropdown = (triggerField: Form | undefined) =>
    triggerField && formData[triggerField.fields.slug] === "No";

  const findSpecifyField = (forms: Form[]) =>
    forms?.find(
      (f: Form) =>
        f.fields.fieldType === "Text" &&
        f.fields.label?.toLowerCase().includes("specify"),
    );

  const findCheckboxField = (forms: Form[]) =>
    forms?.find(
      (f: Form) =>
        (f.fields.fieldType === "Select" &&
          f.fields.label?.toLowerCase().includes("read")) ||
        f.fields.label?.toLowerCase().includes("write"),
    );

  const findOtherTextField = (forms: Form[]) =>
    forms?.find((f: Form) => f.fields.fieldType === "Text");

  const handleDropdownChange = (fieldSlug: string, option: string) => {
    handleChange(fieldSlug, option);
    closeDropdown(fieldSlug);
  };

  const handleCheckboxChange = (
    groupSlug: string,
    option: string,
    checked: boolean,
  ) => {
    const existingValues = Array.isArray(formData[groupSlug])
      ? [...formData[groupSlug]]
      : [];

    let updatedValues;

    if (checked) {
      updatedValues = [...existingValues, option];
    } else {
      updatedValues = existingValues.filter((val) => val !== option);
    }

    handleChange(groupSlug, updatedValues);
  };

  const renderYesNoRadios = (field: FormField, formIdx: number) => (
    <div className="mb-4" key={`${field.slug}-${formIdx}`}>
      <fieldset className="mb-4">
        <p className="customh6 mb-3 fw-semibold">{field.label}</p>

        {field.placeholder && (
          <p className="mb-3 d-flex">{field.placeholder}</p>
        )}

        <div className="d-flex gap-3">
          {field.options?.map((option, optIdx) => (
            <div className="form-check" key={`${field.slug}-${option}`}>
              <input
                className="form-check-input"
                type="radio"
                name={field.slug}
                id={`${field.slug}-${optIdx}`}
                value={option}
                checked={formData[field.slug] === option}
                onChange={(e) => handleChange(field.slug, e.target.value)}
              />
              <label
                className="form-check-label"
                htmlFor={`${field.slug}-${optIdx}`}
              >
                {option}
              </label>
            </div>
          ))}
        </div>
      </fieldset>
    </div>
  );

  const renderSpecifyInput = (specifyField: Form, formIdx: number) => (
    <div className="mb-3" key={`${specifyField.fields.slug}-${formIdx}`}>
      <label
        className="form-label fw-semibold"
        htmlFor={`input-${specifyField.fields.slug}`}
      >
        {specifyField.fields.label}
      </label>
      <input
        type="text"
        id={`input-${specifyField.fields.slug}`}
        className="form-control"
        value={normalizeInputValue(formData[specifyField.fields.slug])}
        onChange={(e) => handleChange(specifyField.fields.slug, e.target.value)}
        aria-required={specifyField.fields.required}
      />
    </div>
  );

  const renderCheckboxOptions = (checkboxField: Form, formIdx: number) => (
    <div className="d-flex gap-4" key={`checkbox-${formIdx}`}>
      {checkboxField.fields.options?.map((option: string) => {
        const checkboxKey = `${checkboxField.fields.slug}-${option.trim().toLowerCase()}`;
        const selectedValues: string[] = Array.isArray(
          formData[checkboxField.fields.slug],
        )
          ? (formData[checkboxField.fields.slug] as string[])
          : [];
        return (
          <div className="form-check " key={checkboxKey}>
            <input
              className="form-check-input"
              type="checkbox"
              id={checkboxKey}
              checked={selectedValues.includes(option)}
              onChange={(e) =>
                handleCheckboxChange(
                  checkboxField.fields.slug,
                  option,
                  e.target.checked,
                )
              }
            />
            <label className="form-check-label" htmlFor={checkboxKey}>
              {option.trim()}
            </label>
          </div>
        );
      })}
    </div>
  );

  const sortAlphabetically = (options: string[] = []) =>
    [...options].sort((a, b) =>
      a.localeCompare(b, undefined, { sensitivity: "base" }),
    );

  const renderLanguageDropdown = (
    field: FormField,
    forms: Form[],
    formIdx: number,
  ) => {
    const triggerField = findTriggerField(forms);

    if (!shouldShowDropdown(triggerField)) return null;

    const specifyField = findSpecifyField(forms);
    const checkboxField = findCheckboxField(forms);

    return (
      <div
        className="conditional-radio-col"
        key={`${field.slug}-${formIdx}`}
        ref={(el) => {
          if (el) dropdownRefs.current[field.slug] = el;
        }}
      >
        <div className="mb-4 py-3">
          {field.label && (
            <p className="customh6 mb-3" id={`${field.slug}-label`}>
              {field.label}
            </p>
          )}

          <div className="position-relative mb-3">
            <button
              type="button"
              className="form-select text-start d-flex justify-content-between align-items-center dropdown-toggle-button"
              onClick={() => toggleDropdown(field.slug)}
              aria-haspopup="listbox"
              aria-expanded={openDropdowns[field.slug]}
              aria-labelledby={`${field.slug}-label`}
            >
              <span className="placeholder-text">
                {formData[field.slug] || UITexts.select}
              </span>
              <FontAwesomeIcon
                icon={faChevronDown}
                className={`dropdown-chevron ${openDropdowns[field.slug] ? "rotated" : ""}`}
                aria-hidden="true"
              />
            </button>

            {openDropdowns[field.slug] && (
              <ul
                className="dropdown-menu show position-absolute dropdown-menu-custom"
                aria-labelledby={`${field.slug}-label`}
              >
                {sortAlphabetically(field.options)?.map((option) => (
                  <li key={`${field.slug}-${option}`}>
                    <button
                      type="button"
                      className="dropdown-item"
                      onClick={() => handleDropdownChange(field.slug, option)}
                      aria-current={
                        formData[field.slug] === option ? "true" : undefined
                      }
                    >
                      {option}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {formData[field.slug] === "Other" &&
            specifyField &&
            renderSpecifyInput(specifyField, formIdx)}

          {checkboxField?.fields.options &&
            renderCheckboxOptions(checkboxField, formIdx)}
        </div>
      </div>
    );
  };

  const renderRadioAndDropdownSection = (section: SubSection) => (
    <div key={section.sys.id}>
      {section.fields.forms?.map((form: Form, formIdx: number) => {
        const field = form.fields;

        if (isYesNoQuestion(field)) {
          return renderYesNoRadios(field, formIdx);
        }

        if (isDropdownQuestion(field)) {
          return renderLanguageDropdown(
            field,
            section.fields.forms || [],
            formIdx,
          );
        }

        return null;
      })}
    </div>
  );

  const renderRadioOption = (
    field: FormField,
    option: string,
    optIdx: number,
  ) => (
    <div className="form-check d-flex align-items-start" key={optIdx}>
      <input
        className="form-check-input my-2 "
        type="radio"
        name={field.slug}
        id={`${field.slug}-${optIdx}`}
        value={option}
        checked={formData[field.slug] === option}
        onChange={(e) => {
          handleChange(field.slug, e.target.value);
        }}
      />
      <label
        className="form-check-label ms-2 race-radio-label"
        htmlFor={`${field.slug}-${optIdx}`}
      >
        {option}
      </label>
    </div>
  );

  const renderOtherInput = (otherField: Form) => (
    <input
      type="text"
      id={`input-${otherField.fields.slug}`}
      className="form-control mt-3 other-input"
      value={normalizeInputValue(formData[otherField.fields.slug])}
      onChange={(e) => handleChange(otherField.fields.slug, e.target.value)}
      placeholder={otherField.fields.label}
      aria-label={otherField.fields.label}
      aria-required={otherField.fields.required}
    />
  );

  const renderRadioSection = (section: SubSection, sectionIdx: number) => (
    <div key={sectionIdx} className="pb-4 border-bottom">
      {section.fields.forms?.map((form: Form) => {
        const field = form.fields;

        if (field.fieldType === "Select" && field.options) {
          const otherField =
            formData[field.slug] === "Other"
              ? findOtherTextField(section.fields.forms || [])
              : null;

          return (
            <div key={section.sys.id}>
              <p
                className="customh6 mb-3 fw-semibold min-text text-h6"
                id={`${field.slug}-group-label`}
              >
                {field.label}
              </p>
              {field.placeholder && <p className="mb-3">{field.placeholder}</p>}

              <div
                aria-labelledby={`${field.slug}-group-label`}
                aria-required={field.required}
              >
                {field.options.map((option: string, optIdx: number) =>
                  renderRadioOption(field, option, optIdx),
                )}
              </div>

              {otherField && renderOtherInput(otherField)}
            </div>
          );
        }

        return null;
      })}
    </div>
  );

  return (
    <div className="mt-3 text-body bottom-spacing">
      <div className="mb-2">
        <p className="customh2 text-primary fw-semibold">{currentStep.title}</p>
        {currentStep.description && (
          <div className="mb-3">
            {documentToReactComponents(currentStep.description)}
          </div>
        )}
      </div>

      {currentStep.sections?.map((section: SubSection, sectionIdx: number) => {
        const theme =
          section.fields?.theme?.[0]?.fields?.dynamicStyles?.questionTheme;

        if (theme === "radio-and-dropdown") {
          return renderRadioAndDropdownSection(section);
        }

        if (theme === "radio") {
          return renderRadioSection(section, sectionIdx);
        }

        return null;
      })}

      {renderButton}
    </div>
  );
}
