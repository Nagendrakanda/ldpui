"use client";
import {
  faEye,
  faEyeSlash,
  faChevronDown,
  faMagnifyingGlass,
} from "@fortawesome/free-solid-svg-icons";
import { useState, useEffect, useRef, useCallback } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import "@/styles/DynamicForm.css";
import "@/styles/FaqLayout.css";
import { UITexts } from "@/utils/constants";
import ErrorMessage from "./common/ErrorMessage";
import { getDisplayValue, today } from "@/utils/commonHelper";
import { faCalendar } from "@fortawesome/free-regular-svg-icons";
import {
  BasicInputProps,
  InputFieldProps,
  SelectFieldProps,
  DateInputProps,
  PhoneInputFieldProps,
  DefaultInputFieldProps,
  ContentfulFormField,
  InputFieldState,
  TextareaInputProps,
} from "@/types/dynamicForm.types";

function hasLeadingOrTrailingSpaces(val: string): boolean {
  return val !== val.trim();
}

const isToggleChecked = (value: string): boolean => {
  const normalized = value.trim().toLowerCase();
  return (
    normalized === "true" ||
    normalized === "1" ||
    normalized === "yes" ||
    normalized === "on"
  );
};

const normalizeFormValue = (value?: string | string[]): string => {
  if (Array.isArray(value)) return value.join(", ");
  return typeof value === "string" ? value : "";
};

const normalizeDependentValue = (
  value?: string | string[],
): string | undefined => {
  if (Array.isArray(value)) return value.join(", ");
  return typeof value === "string" ? value : undefined;
};

function isLengthInvalid(
  value: string,
  minLength?: number,
  maxLength?: number,
): string | null {
  if (minLength && value.length < minLength) {
    return `${UITexts.minimum} ${minLength} ${UITexts.charRequired}`;
  }
  if (maxLength && value.length > maxLength) {
    return `${UITexts.maximum} ${maxLength} ${UITexts.charAllowed}`;
  }
  return null;
}

function isPatternInvalid(
  value: string,
  pattern?: string,
  invalidMessage?: string,
): string | null {
  if (!pattern) {
    return null;
  }

  try {
    const regex = new RegExp(pattern);
    return regex.test(value)
      ? null
      : (invalidMessage ?? UITexts.invalidInputFormat);
  } catch {
    return null;
  }
}

function parseIsoDateAsLocal(value: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (
    !Number.isFinite(year) ||
    !Number.isFinite(month) ||
    !Number.isFinite(day)
  )
    return null;

  const parsed = new Date(year, month - 1, day);
  parsed.setHours(0, 0, 0, 0);

  // Validate exact same local date components (guards invalid dates like 2026-02-31).
  if (
    parsed.getFullYear() !== year ||
    parsed.getMonth() !== month - 1 ||
    parsed.getDate() !== day
  ) {
    return null;
  }

  return parsed;
}

function isFutureDateInvalid(
  value: string,
  fieldType?: string,
  noFutureDate?: boolean,
): string | null {
  if (fieldType?.toLowerCase() !== "date" || !noFutureDate) return null;

  const inputDate = parseIsoDateAsLocal(value);
  if (!inputDate) return null;
  const todayDate = new Date();
  todayDate.setHours(0, 0, 0, 0);

  return inputDate > todayDate ? UITexts.futureDateError : null;
}

function clampFutureDateToToday(value: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return value;

  const parsed = parseIsoDateAsLocal(value);
  if (!parsed) return value;

  const todayDate = new Date();
  todayDate.setHours(0, 0, 0, 0);
  if (parsed > todayDate) {
    return today;
  }

  return value;
}

function SelectField({
  label,
  placeholder,
  disabled,
  openDropdown,
  setOpenDropdown,
  onSelect,
  error,
  touched,
  displayValue,
  value,
  filteredOptions,
  dropdownRef,
  onBlurValidation,
  showDependentOptionLabel,
}: Readonly<SelectFieldProps>) {
  const triggerRef = useRef<HTMLButtonElement>(null);
  const firstOptionRef = useRef<HTMLButtonElement>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const typeaheadRef = useRef("");
  const typeaheadTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(
    null,
  );
  const searchInputRef = useRef<HTMLInputElement>(null);
  const optionRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const shouldShowSearch = (filteredOptions?.length ?? 0) > 10;
  const getOptionLabel = (option: string): string => {
    if (!showDependentOptionLabel) return option.trim();
    const normalizedOption = option.trim();
    const separatorIndex = normalizedOption.lastIndexOf("-");
    if (separatorIndex < 0) return normalizedOption;
    return normalizedOption.slice(0, separatorIndex).trim();
  };
  const visibleOptions = shouldShowSearch
    ? (filteredOptions ?? []).filter((opt: string) =>
        getOptionLabel(opt).toLowerCase().startsWith(searchTerm.toLowerCase()),
      )
    : (filteredOptions ?? []);
  const openedByKeyboardRef = useRef(false);

  const closeDropdown = useCallback(() => {
    setOpenDropdown(false);
    setSearchTerm("");
  }, [setOpenDropdown, setSearchTerm]);

  useEffect(() => {
    if (!openDropdown) return;

    requestAnimationFrame(() => {
      setActiveIndex(0);
      if (shouldShowSearch) {
        searchInputRef.current?.focus();
      } else if (openedByKeyboardRef.current) {
        firstOptionRef.current?.focus();
      }
    });

    const handleClickOutside = (event: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        closeDropdown();
      }
    };

    // Use 'click' instead of 'mousedown' or 'pointerdown'
    document.addEventListener("click", handleClickOutside);

    // Reset keyboard flag when closing
    return () => {
      document.removeEventListener("click", handleClickOutside);
      openedByKeyboardRef.current = false;
    };
  }, [openDropdown, shouldShowSearch, dropdownRef, closeDropdown]);
  const handleBlur = (e: React.FocusEvent) => {
    const currentTarget = dropdownRef.current;
    const relatedTarget = e.relatedTarget as Node | null;

    globalThis.setTimeout(() => {
      const active = document.activeElement;
      if (!currentTarget) return;

      if (relatedTarget && currentTarget.contains(relatedTarget)) {
        return;
      }

      if (active && currentTarget.contains(active)) {
        return;
      }

      closeDropdown();
      onBlurValidation?.(e);
    }, 0);
  };

  const handleTriggerKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      if (!disabled) {
        openedByKeyboardRef.current = true;
        setOpenDropdown(true);
      }
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      if (!disabled) {
        openedByKeyboardRef.current = true;
        setOpenDropdown(true);
        requestAnimationFrame(() => {
          if (shouldShowSearch) {
            searchInputRef.current?.focus();
          } else {
            optionRefs.current[0]?.focus();
          }
        });
      }
    } else if (e.key === "Escape") {
      e.preventDefault();
      closeDropdown();
    } else if (e.key.length === 1) {
      e.preventDefault();
      if (!disabled) {
        openedByKeyboardRef.current = true;
        setOpenDropdown(true);
        requestAnimationFrame(() => {
          if (shouldShowSearch) {
            setSearchTerm(e.key);
            searchInputRef.current?.focus();
          } else {
            // Ensure option refs are mounted before typeahead focus.
            requestAnimationFrame(() => {
              handleTypeahead(e.key);
            });
          }
        });
      }
    }
  };

  const focusOption = (index: number) => {
    const clamped = Math.max(0, Math.min(index, visibleOptions.length - 1));
    setActiveIndex(clamped);
    optionRefs.current[clamped]?.focus();
  };

  const handleTypeahead = (key: string) => {
    if (key?.length !== 1 || !visibleOptions?.length) return;

    typeaheadRef.current = `${typeaheadRef.current}${key.toLowerCase()}`;
    if (typeaheadTimeoutRef.current) {
      globalThis.clearTimeout(typeaheadTimeoutRef.current);
    }
    typeaheadTimeoutRef.current = globalThis.setTimeout(() => {
      typeaheadRef.current = "";
    }, 500);

    const startIndex = Math.max(activeIndex, 0);
    const combined = [
      ...visibleOptions.slice(startIndex + 1),
      ...visibleOptions.slice(0, startIndex + 1),
    ];
    const matchIndexInCombined = combined.findIndex((opt) =>
      getOptionLabel(opt).toLowerCase().startsWith(typeaheadRef.current),
    );
    if (matchIndexInCombined >= 0) {
      const actualIndex =
        (startIndex + 1 + matchIndexInCombined) % visibleOptions.length;
      focusOption(actualIndex);
    }
  };

  const handleSearchKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      focusOption(0);
    } else if (e.key === "Escape") {
      e.preventDefault();
      closeDropdown();
      triggerRef.current?.focus();
    }
  };

  return (
    <div
      className="expand-style position-relative"
      ref={dropdownRef}
      onBlurCapture={handleBlur}
    >
      <label
        className="field-title desktop-ellipsis w-100"
        data-bs-toggle="tooltip"
        data-bs-placement="top"
        title={label}
      >
        {label}
      </label>

      <button
        ref={triggerRef}
        onKeyDown={handleTriggerKeyDown}
        type="button"
        onClick={(e) => {
          e.preventDefault();
          if (disabled) return;
          openedByKeyboardRef.current = false;
          setOpenDropdown((prev) => !prev);
          if (openDropdown) {
            closeDropdown();
          } else {
            setOpenDropdown(true);
          }
        }}
        className={`d-flex align-items-center justify-content-between rounded px-2 py-2 button.point w-100 input-field-style dropdown-list ${
          disabled ? "coverage-details-dropdown" : "bg-white"
        }`}
        disabled={disabled}
      >
        <span
          className="text-heading-primary fw-normal dropdown-text"
          title={displayValue}
        >
          {displayValue}
        </span>
        <FontAwesomeIcon
          icon={faChevronDown}
          className={`dropdown-icon ${openDropdown ? "rotated" : ""}`}
        />
      </button>

      {!disabled && openDropdown && (
        <ul className="dropdown-list dropdown-unorderlist position-absolute w-100 bg-white rounded list-unstyled">
          {/* Search ONLY if more than 10 options */}
          {shouldShowSearch ? (
            <li className="px-3 py-2">
              <div className="position-relative mt-2">
                <FontAwesomeIcon
                  icon={faMagnifyingGlass}
                  className="position-absolute top-50 start-0 translate-middle-y ms-2 text-muted"
                />
                <input
                  type="text"
                  ref={searchInputRef}
                  className="form-control search-container"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  onClick={(e) => e.stopPropagation()}
                  onKeyDown={handleSearchKeyDown}
                />
              </div>
            </li>
          ) : (
            <li className="px-3 py-2 text-muted">-- {placeholder} --</li>
          )}

          {visibleOptions?.length ? (
            visibleOptions.map((opt: string, index: number) => {
              const optionLabel = getOptionLabel(opt);
              const handleSelect = () => {
                onSelect(opt);
                closeDropdown();
                triggerRef.current?.focus();
              };

              return (
                <li key={`${opt}-${index}`}>
                  <button
                    type="button"
                    ref={(el) => {
                      optionRefs.current[index] = el;
                      if (index === 0) firstOptionRef.current = el;
                    }}
                    className={`w-100 text-start px-3 py-2 dropdown-option ${
                      displayValue.trim().toLowerCase() ===
                        optionLabel.toLowerCase() || value === opt
                        ? "selected"
                        : ""
                    }`}
                    onPointerUp={handleSelect}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        handleSelect();
                      } else if (e.key === "ArrowDown") {
                        e.preventDefault();
                        focusOption(index + 1);
                      } else if (e.key === "ArrowUp") {
                        e.preventDefault();
                        if (index === 0 && shouldShowSearch) {
                          searchInputRef.current?.focus();
                          setActiveIndex(0);
                        } else {
                          focusOption(index - 1);
                        }
                      } else if (e.key === "Escape") {
                        e.preventDefault();
                        closeDropdown();
                        triggerRef.current?.focus();
                      } else if (!shouldShowSearch && e.key.length === 1) {
                        e.preventDefault();
                        handleTypeahead(e.key);
                      }
                    }}
                  >
                    {optionLabel}
                  </button>
                </li>
              );
            })
          ) : (
            <li className="px-3 py-2 text-muted">
              {UITexts.noOptionsAvailable}
            </li>
          )}
        </ul>
      )}

      <ErrorMessage show={touched && !!error} message={error} />
    </div>
  );
}

function SelectInputField(props: Readonly<SelectFieldProps>) {
  return <SelectField {...props} />;
}

function TextareaInputField({
  label,
  commonProps,
  error,
  touched,
}: Readonly<TextareaInputProps>) {
  const isInvalid = touched && !!error;
  return (
    <div className="expand-style">
      <label
        className=" field-title desktop-ellipsis w-100"
        data-bs-toggle="tooltip"
        data-bs-placement="top"
        title={label}
      >
        {label}
      </label>
      <textarea
        {...commonProps}
        rows={3}
        className={`form-control textarea-style mb-0 ${isInvalid ? "is-invalid" : ""}`}
      />
      <ErrorMessage show={touched && !!error} message={error} />
    </div>
  );
}

function DateInputField({
  label,
  commonProps,
  error,
  touched,
  dateRef,
}: Readonly<DateInputProps>) {
  const openPicker = () => {
  const input = dateRef.current;
  if (!input) return;
  if (document.activeElement === input) {
    input.blur();
    return;
  }
  input.focus();
  if (input.showPicker) {
    input.showPicker();
  }
};
  return (
    <div className="mb-2 mb-md-3">
      <label
        className="field-title desktop-ellipsis w-100"
        data-bs-toggle="tooltip"
        data-bs-placement="top"
        title={label}
      >
        {label}
      </label>
      <div className=" position-relative">
        <input
          {...commonProps}
          ref={dateRef}
          type="date"
          className={`${commonProps.className} date-input`}
          max={today}
        />

        <button
          type="button"
          className="date-calendar-btn"
          aria-label="Open calendar"
          onMouseDown={(e) => e.preventDefault()}
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            openPicker();
          }}
        >
          <FontAwesomeIcon size="lg" icon={faCalendar} />
        </button>
        
      </div>

      <ErrorMessage show={touched && !!error} message={error} />
    </div>
  );
}

function PasswordInputField({
  label,
  commonProps,
  error,
  touched,
}: Readonly<BasicInputProps>) {
  const [showPassword, setShowPassword] = useState(false);

  return (
    <div className="expand-style">
      <label
        className="field-title desktop-ellipsis w-100"
        data-bs-toggle="tooltip"
        data-bs-placement="top"
        title={label}
      >
        {label}
      </label>

      <div className="position-relative">
        <input
          {...commonProps}
          type={showPassword ? "text" : "password"}
          autoComplete="current-password"
        />

        <button
          type="button"
          className="password-eye-btn"
          onClick={() => setShowPassword((prev) => !prev)}
        >
          <FontAwesomeIcon icon={showPassword ? faEyeSlash : faEye} />
        </button>
      </div>

      <ErrorMessage show={touched && !!error} message={error} />
    </div>
  );
}

function PhoneInputField({
  label,
  commonProps,
  value,
  handlePhoneChange,
  error,
  touched,
  validate,
  setTouched,
  setError,
}: Readonly<PhoneInputFieldProps>) {
  const formatPhoneNumber = (val: string) => {
    const cleaned = val.replaceAll(/\D/g, "");
    if (cleaned.length === 0) return "";
    if (cleaned.length <= 3) return cleaned;
    if (cleaned.length <= 6)
      return `(${cleaned.slice(0, 3)}) ${cleaned.slice(3)}`;
    return `(${cleaned.slice(0, 3)}) ${cleaned.slice(3, 6)}-${cleaned.slice(6, 10)}`;
  };

  return (
    <div className="expand-style">
      <label
        className="field-title desktop-ellipsis w-100"
        data-bs-toggle="tooltip"
        data-bs-placement="top"
        title={label}
      >
        {label}
      </label>

      <input
        {...commonProps}
        value={formatPhoneNumber(value)}
        onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
          handlePhoneChange(e.target.value)
        }
        onBlur={() => {
          setTouched(true);
          const err = validate(value);
          setError(err);
        }}
      />

      <ErrorMessage show={touched && !!error} message={error} />
    </div>
  );
}

function ToggleInputField({
  label,
  safeLabel,
  checked,
  disabled,
  onToggle,
  onBlur,
  error,
  touched,
}: Readonly<{
  label?: string;
  safeLabel?: string;
  checked: boolean;
  disabled?: boolean;
  onToggle: (checked: boolean) => void;
  onBlur: (e?: React.FocusEvent) => void;
  error: string;
  touched: boolean;
}>) {
  return (
    <div className="expand-style">
      <div className="toggle-field">
        <label htmlFor={safeLabel} className="toggle-control d-flex ">
          <input
            id={safeLabel}
            type="checkbox"
            role="switch"
            checked={checked}
            disabled={disabled}
            onChange={(e) => onToggle(e.target.checked)}
            onBlur={onBlur}
          />
          <span className="toggle-slider" aria-hidden="true" />
        </label>
        <label htmlFor={safeLabel} className="toggle-label">
          {label}
        </label>
      </div>
      <ErrorMessage show={touched && !!error} message={error} />
    </div>
  );
}

function RadioInputField({
  label,
  safeLabel,
  questionNumber,
  value,
  options,
  disabled,
  onChange,
  onBlur,
  error,
  touched,
}: Readonly<{
  label?: string;
  safeLabel?: string;
  questionNumber?: number;
  value: string;
  options?: string[];
  disabled?: boolean;
  onChange: (value: string) => void;
  onBlur: (e?: React.FocusEvent) => void;
  error: string;
  touched: boolean;
}>) {
  const normalizedOptions = (options?.length ? options : ["Yes", "No"]).map(
    (option) => option.trim(),
  );
  const displayLabel =
    questionNumber && questionNumber > 1 && label
      ? `${questionNumber - 1}. ${label}`
      : label;
  return (
    <div className="radio-btn-style">
      <label
        className="field-title desktop-ellipsis w-100"
        data-bs-toggle="tooltip"
        data-bs-placement="top"
        title={displayLabel}
      >
        {displayLabel}
      </label>
      <div
        role="radiogroup"
        aria-label={label}
        className="radio-group d-flex gap-4"
      >
        {normalizedOptions.map((option) => {
          const optionId = `${safeLabel}-${option.toLowerCase().replaceAll(/\s+/g, "-")}`;
          return (
            <div className="form-check radio-label" key={option}>
              <input
                className="form-check-input radio-input"
                type="radio"
                name={safeLabel}
                id={optionId}
                value={option}
                checked={value.trim().toLowerCase() === option.toLowerCase()}
                disabled={disabled}
                onChange={(e) => onChange(e.target.value)}
                onBlur={onBlur}
              />
              <label
                className="form-check-label radio-label"
                htmlFor={optionId}
              >
                {option}
              </label>
            </div>
          );
        })}
      </div>
      <ErrorMessage show={touched && !!error} message={error} />
    </div>
  );
}

function CheckboxInputField({
  label,
  safeLabel,
  value,
  options,
  helperText,
  disabled,
  onChange,
  onBlur,
  error,
  touched,
}: Readonly<{
  label?: string;
  safeLabel?: string;
  value: string;
  options?: string[];
  helperText?: string;
  disabled?: boolean;
  onChange: (value: string) => void;
  onBlur: (e?: React.FocusEvent) => void;
  error: string;
  touched: boolean;
}>) {
  const fieldLabel = label?.trim();
  const checkboxOption =
    options?.find((option) => option.trim())?.trim() ||
    fieldLabel ||
    safeLabel ||
    "checkbox";
  const optionId = `${safeLabel}-${checkboxOption.toLowerCase().replaceAll(/\s+/g, "-")}`;
  const checked =
    isToggleChecked(value) ||
    value.trim().toLowerCase() === checkboxOption.toLowerCase() ||
    (fieldLabel
      ? value.trim().toLowerCase() === fieldLabel.toLowerCase()
      : false);

  return (
    <div className="expand-style">
      {fieldLabel && (
        <label
          className="field-title desktop-ellipsis w-100"
          data-bs-toggle="tooltip"
          data-bs-placement="top"
          title={fieldLabel}
        >
          {fieldLabel}
        </label>
      )}
      <div
        aria-label={fieldLabel || checkboxOption}
        className="checkbox-group d-flex gap-4 mt-2"
      >
        <div className="form-check checkbox-option">
          <input
            className="form-check-input checkbox-input"
            type="checkbox"
            name={safeLabel}
            id={optionId}
            value={checkboxOption}
            checked={checked}
            disabled={disabled}
            onChange={(e) => onChange(e.target.checked ? checkboxOption : "")}
            onBlur={onBlur}
          />
          <label className="form-check-label checkbox-label" htmlFor={optionId}>
            {checkboxOption}
          </label>
        </div>
      </div>
      <ErrorMessage show={touched && !!error} message={error} />
      {helperText && <div className="form-bottom-text mt-3">{helperText}</div>}
    </div>
  );
}

function MultiSelectInputField({
  label,
  safeLabel,
  value,
  options,
  helperText,
  disabled,
  onChange,
  onBlur,
  error,
  touched,
}: Readonly<{
  label?: string;
  safeLabel?: string;
  value: string;
  options?: string[];
  helperText?: string;
  disabled?: boolean;
  onChange: (value: string) => void;
  onBlur: (e?: React.FocusEvent) => void;
  error: string;
  touched: boolean;
}>) {
  const groupRef = useRef<HTMLDivElement>(null);
  const normalizedOptions = (options ?? [])
    .map((option) => option.trim())
    .filter(Boolean);
  const selectedOptions = value
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
  const isSelected = (option: string) =>
    selectedOptions.some(
      (selected) => selected.toLowerCase() === option.toLowerCase(),
    );

  const handleOptionToggle = (option: string, checked: boolean) => {
    const withoutOption = selectedOptions.filter(
      (selected) => selected.toLowerCase() !== option.toLowerCase(),
    );
    const nextSelection = checked ? [...withoutOption, option] : withoutOption;
    onChange(nextSelection.join(", "));
  };

  const handleGroupBlur = (e: React.FocusEvent<HTMLDivElement>) => {
    const relatedTarget = e.relatedTarget as Node | null;
    if (relatedTarget && groupRef.current?.contains(relatedTarget)) {
      return;
    }
    onBlur(e);
  };

  return (
    <div className="expand-style">
      {label && (
        <label
          className="field-title desktop-ellipsis w-100"
          data-bs-toggle="tooltip"
          data-bs-placement="top"
          title={label}
        >
          {label}
        </label>
      )}
      <div
        ref={groupRef}
        aria-label={label}
        className="checkbox-group d-flex gap-4 mt-2"
        onBlurCapture={handleGroupBlur}
      >
        {normalizedOptions.map((option) => {
          const optionId = `${safeLabel}-${option.toLowerCase().replaceAll(/\s+/g, "-")}`;
          return (
            <div className="form-check checkbox-option" key={option}>
              <input
                className="form-check-input checkbox-input"
                type="checkbox"
                name={`${safeLabel}[]`}
                id={optionId}
                value={option}
                checked={isSelected(option)}
                disabled={disabled}
                onChange={(e) => handleOptionToggle(option, e.target.checked)}
              />
              <label
                className="form-check-label checkbox-label"
                htmlFor={optionId}
              >
                {option}
              </label>
            </div>
          );
        })}
      </div>
      <ErrorMessage show={touched && !!error} message={error} />
      {helperText && <div className="form-bottom-text mt-3">{helperText}</div>}
    </div>
  );
}

function DefaultInputField({
  label,
  commonProps,
  inputType,
  touched,
  error,
  field,
  safeLabel,
}: Readonly<DefaultInputFieldProps>) {
  return (
    <div className="expand-style">
      <label
        className="field-title desktop-ellipsis w-100"
        data-bs-toggle="tooltip"
        data-bs-placement="top"
        title={label}
      >
        {label}
      </label>

      <input
        {...commonProps}
        type={inputType}
        aria-describedby={field?.helperText ? `${safeLabel}-helper` : undefined}
      />

      {touched && error && (
        <div className="invalid-feedback d-block" aria-live="polite">
          {error}
        </div>
      )}

      {field?.helperText && (
        <div className="form-bottom-text ">{field.helperText}</div>
      )}
    </div>
  );
}

function useInputFieldState(
  field: ContentfulFormField["fields"] | undefined,
  value: string,
  onChange: ((value: string, error: string) => void) | undefined,
  dependentOnValue: string | undefined,
  filterFn: ((option: string, parentValue: string) => boolean) | undefined,
  disabled: boolean,
) {
  const { label, fieldType, placeholder, required, options } = field || {};
  const normalizedType = fieldType?.toLowerCase().replaceAll(/\s+/g, "");
  const dateRef = useRef<HTMLInputElement>(null);
  const inputValidations = field?.inputValidations || {};
  const { minLength, maxLength, pattern, errorMessage, invalidMessage } =
    inputValidations;
  const safeLabel = label ? label?.trim() : "";
  const isZipField =
    (safeLabel?.toLowerCase().includes("zip") ||
      safeLabel?.toLowerCase().includes("postal")) ??
    false;
  const zipPattern = /^(?!0{5}(?:-0{4})?$)\d{5}(?:-\d{4})?$/;
  const effectivePattern = isZipField ? zipPattern.source : pattern;

  const effectiveMaxLength = isZipField ? (maxLength ?? 10) : maxLength;

  const formatZipInput = (val: string) => {
    const digits = val.replaceAll(/\D/g, "");
    if (digits.length <= 5) return digits;
    return `${digits.slice(0, 5)}-${digits.slice(5, 9)}`;
  };
  const [error, setError] = useState("");
  const [errorValue, setErrorValue] = useState(value);
  const [touched, setTouched] = useState(false);
  const [openDropdown, setOpenDropdown] = useState<boolean>(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const dependentValueInvalid =
    normalizedType === "select" &&
    !!dependentOnValue &&
    !!filterFn &&
    !!value &&
    !options
      ?.filter((opt: string) => filterFn(opt, dependentOnValue))
      ?.some(
        (opt: string) =>
          opt.trim().toLowerCase() === value.trim().toLowerCase(),
      );

  // Clear value if dependent value changes and current value is no longer valid
  useEffect(() => {
    if (dependentValueInvalid) {
      onChange?.("", "");
    }
  }, [dependentValueInvalid, onChange]);

  const validate = (val: string): string => {
    const trimmed = val.trim();

    if (hasLeadingOrTrailingSpaces(val)) {
      return UITexts.noSpacesAllowed;
    }

    if (required && !trimmed) {
      return errorMessage || UITexts.requiredField;
    }

    if (!trimmed) {
      return "";
    }

    const lengthError = isLengthInvalid(trimmed, minLength, maxLength);
    if (lengthError) return lengthError;

    const patternError = isPatternInvalid(
      trimmed,
      effectivePattern,
      invalidMessage,
    );
    if (patternError) return patternError;

    const dateError = isFutureDateInvalid(
      trimmed,
      fieldType,
      inputValidations?.noFutureDate,
    );
    if (dateError) return dateError;

    return "";
  };

  const handleBlur = (e?: React.FocusEvent) => {
    if (e && !dropdownRef.current?.contains(e.relatedTarget as Node)) {
      setOpenDropdown(false);
    }
    {
      if (!touched) setTouched(true);
      const err = validate(value);
      setError(err);
      setErrorValue(value);
      onChange?.(value, err);
    }
  };

  const handleValueChange = (val: string) => {
    let nextVal = isZipField ? formatZipInput(val) : val;
    if (normalizedType === "date") {
      nextVal = clampFutureDateToToday(nextVal);
    }

    setError("");
    setErrorValue("");

    onChange?.(nextVal, "");
  };
  const effectiveError = errorValue === value ? error : "";

  const commonInputProps: React.InputHTMLAttributes<HTMLInputElement> = {
    id: safeLabel,
    name: safeLabel,
    value,
    required,
    placeholder,
    disabled,
    maxLength: effectiveMaxLength,
    pattern: effectivePattern,
    inputMode: isZipField ? ("numeric" as const) : undefined,
    autoComplete: isZipField ? "postal-code" : undefined,
    className: `form-control input-field-style ${touched && effectiveError ? "is-invalid" : ""}`,
    onChange: (e: React.ChangeEvent<HTMLInputElement>) =>
      handleValueChange(e.target.value),
    onBlur: handleBlur,
  };

  const commonTextareaProps: React.TextareaHTMLAttributes<HTMLTextAreaElement> =
    {
      id: safeLabel,
      name: safeLabel,
      value,
      required,
      placeholder,
      disabled,
      maxLength: effectiveMaxLength,
      className: `form-control textarea-style ${touched && effectiveError ? "is-invalid" : ""}`,
      onChange: (e: React.ChangeEvent<HTMLTextAreaElement>) =>
        handleValueChange(e.target.value),
      onBlur: handleBlur,
    };

  // it filters if both dependentOnValue and filterFn are provided
  const filteredOptions = (
    dependentOnValue && filterFn
      ? options?.filter((opt: string) => filterFn(opt, dependentOnValue))
      : options
  )
    ?.map((opt: string) => opt.trim())
    .filter(Boolean)
    .sort((a: string, b: string) =>
      a.localeCompare(b, undefined, { sensitivity: "base" }),
    )
    .filter((opt: string, index: number, arr: string[]) => {
      if (index === 0) return true;
      return opt.toLowerCase() !== arr[index - 1].toLowerCase();
    });

  const displayValue = getDisplayValue(
    value,
    placeholder,
    disabled,
    dependentOnValue,
    filterFn,
  );
  const showDependentOptionLabel = Boolean(dependentOnValue && filterFn);

  return {
    label,
    fieldType,
    normalizedType,
    placeholder,
    required,
    options,
    safeLabel,
    error: effectiveError,
    setError,
    setErrorValue,
    touched,
    setTouched,
    openDropdown,
    setOpenDropdown,
    dropdownRef,
    dateRef,
    inputValidations,
    minLength,
    maxLength: effectiveMaxLength,
    pattern: effectivePattern,
    errorMessage,
    invalidMessage,
    validate,
    handleBlur,
    handleValueChange,
    commonInputProps,
    commonTextareaProps,
    filteredOptions,
    displayValue,
    onChange,
    value,
    disabled,
    field,
    isZipField,
    showDependentOptionLabel,
  };
}

function renderInputFieldByType(
  state: InputFieldState,
  radioQuestionNumber?: number,
) {
  const {
    normalizedType,
    label,
    safeLabel,
    value,
    options,
    placeholder,
    disabled,
    openDropdown,
    setOpenDropdown,
    displayValue,
    filteredOptions,
    dropdownRef,
    handleBlur,
    handleValueChange,
    error,
    touched,
    commonInputProps,
    commonTextareaProps,
    dateRef,
    onChange,
    setTouched,
    setError,
    setErrorValue,
    validate,
    field,
    isZipField,
    showDependentOptionLabel,
  } = state;

  if (normalizedType === "select") {
    return (
      <SelectInputField
        label={label}
        safeLabel={safeLabel}
        value={value}
        options={options}
        placeholder={placeholder}
        disabled={disabled}
        openDropdown={openDropdown}
        setOpenDropdown={setOpenDropdown}
        displayValue={displayValue}
        filteredOptions={filteredOptions}
        dropdownRef={dropdownRef}
        onBlurValidation={handleBlur}
        onSelect={handleValueChange}
        error={error}
        touched={touched}
        showDependentOptionLabel={showDependentOptionLabel}
        className={`input-field-style ${touched && error ? "is-invalid" : ""}`}
      />
    );
  }

  if (normalizedType === "textarea") {
    return (
      <TextareaInputField
        label={label}
        commonProps={commonTextareaProps}
        error={error}
        touched={touched}
      />
    );
  }

  if (normalizedType === "date") {
    return (
      <DateInputField
        label={label}
        commonProps={commonInputProps}
        error={error}
        touched={touched}
        dateRef={dateRef}
      />
    );
  }

  if (normalizedType === "password") {
    return (
      <PasswordInputField
        label={label}
        commonProps={commonInputProps}
        error={error}
        touched={touched}
      />
    );
  }

  if (normalizedType === "phone") {
    const handlePhoneChange = (val: string) => {
      const numbersOnly = val.replaceAll(/\D/g, "");
      const limitedNumbers = numbersOnly.slice(0, 10);
      setTouched(true);
      const err = validate(limitedNumbers);
      setError(err);
      setErrorValue(limitedNumbers);
      onChange?.(limitedNumbers, err);
    };

    return (
      <PhoneInputField
        label={label}
        commonProps={commonInputProps}
        value={value}
        handlePhoneChange={handlePhoneChange}
        error={error}
        touched={touched}
        validate={validate}
        setTouched={setTouched}
        setError={setError}
      />
    );
  }

  if (normalizedType === "toggle") {
    const checked = isToggleChecked(value);
    const handleToggle = (checked: boolean) => {
      const nextVal = checked ? "true" : "";
      if (!touched) setTouched(true);
      const err = validate(nextVal);
      setError(err);
      setErrorValue(nextVal);
      onChange?.(nextVal, err);
    };

    return (
      <ToggleInputField
        label={label}
        safeLabel={safeLabel}
        checked={checked}
        disabled={disabled}
        onToggle={handleToggle}
        onBlur={handleBlur}
        error={error}
        touched={touched}
      />
    );
  }

  if (normalizedType === "radio") {
    return (
      <RadioInputField
        label={label}
        safeLabel={safeLabel}
        questionNumber={radioQuestionNumber}
        value={value}
        options={options}
        disabled={disabled}
        onChange={handleValueChange}
        onBlur={handleBlur}
        error={error}
        touched={touched}
      />
    );
  }

  if (normalizedType === "checkbox") {
    return (
      <CheckboxInputField
        label={label}
        safeLabel={safeLabel}
        value={value}
        options={options}
        helperText={field?.helperText}
        disabled={disabled}
        onChange={handleValueChange}
        onBlur={handleBlur}
        error={error}
        touched={touched}
      />
    );
  }

  if (normalizedType === "multiselect") {
    return (
      <MultiSelectInputField
        label={label}
        safeLabel={safeLabel}
        value={value}
        options={options}
        helperText={field?.helperText}
        disabled={disabled}
        onChange={handleValueChange}
        onBlur={handleBlur}
        error={error}
        touched={touched}
      />
    );
  }

  let inputType: "number" | "text" = "text";
  if (normalizedType === "number" && !isZipField) {
    inputType = "number";
  }

  return (
    <DefaultInputField
      label={label}
      commonProps={commonInputProps}
      inputType={inputType}
      touched={touched}
      error={error}
      field={field}
      safeLabel={safeLabel}
    />
  );
}

export default function InputField({
  field,
  onChange,
  value = "",
  dependentOnValue,
  filterFn,
  disabled = false,
  radioQuestionNumber,
}: Readonly<InputFieldProps>) {
  const normalizedValue = normalizeFormValue(value);
  const normalizedDependentOnValue = normalizeDependentValue(dependentOnValue);
  const state = useInputFieldState(
    field,
    normalizedValue,
    onChange,
    normalizedDependentOnValue,
    filterFn,
    disabled,
  );
  return renderInputFieldByType(state, radioQuestionNumber);
}
