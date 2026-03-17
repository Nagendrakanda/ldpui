"use client";
import React, { useMemo, useState, useEffect, useRef } from "react";
import { documentToReactComponents } from "@contentful/rich-text-react-renderer";
import type { Document } from "@contentful/rich-text-types";
import InputField from "@/components/InputField";
import {
  MEMBER_TRANSFER_ARRAY_SEARCH_ATTRIBUTES,
  MEMBER_TRANSFER_BOOLEAN_SEARCH_ATTRIBUTES,
  MEMBER_TRANSFER_DEFAULT_NETWORK_ID,
  MEMBER_TRANSFER_GEOLOCATION_OPTIONS,
  MEMBER_TRANSFER_NUMBER_SEARCH_ATTRIBUTES,
  MEMBER_TRANSFER_OFFICE_DETAIL_LABEL_KEYS,
  MEMBER_TRANSFER_SEARCH_ATTRIBUTE_MAP,
  MEMBER_TRANSFER_SUBMIT_SUCCESS_TIMEOUT_MS,
  MEMBER_TRANSFER_TEXTS,
  SIZE,
  UITexts,
} from "@/utils/constants";
import {
  getColSize,
  getDeviceType,
  getPaginationRange,
  getSafeImageSrc,
  getSourceChannel,
  toSnakeCase,
} from "@/utils/commonHelper";
import {
  MemberTransferFields,
  ProviderSearchResponse,
  ProviderResult,
  SearchPayloadValue,
  SearchPayload,
  MemberTransferViewModel,
} from "@/types/memberTransfer.types";
import type { ContentfulFormField } from "@/types/dynamicForm.types";
import { callSubmitAPI } from "@/services/formSubmit.service";
import SuccessMessageCard from "@/components/common/SuccessMessageCard";
import ProviderDetailsModal from "@/components/member-transfer/ProviderDetailsModal";

import "@/styles/MemberTransfer.css";
import Image from "next/image";

export default function MemberTransfer({
  data,
}: Readonly<{ data: { fields?: MemberTransferFields } }>) {
  const fields = data?.fields;

  const formSuccessMessageField = fields?.formSuccessMessage;

  const configuredSuccessMessage =
    typeof formSuccessMessageField === "string"
      ? formSuccessMessageField.trim()
      : "";
  const submitCardFromSuccessField =
    typeof formSuccessMessageField === "object"
      ? (formSuccessMessageField?.fields?.card?.fields ??
        formSuccessMessageField?.fields)
      : undefined;

  const step1BasicFields = Array.isArray(fields?.step1BasicFields)
    ? fields?.step1BasicFields
    : [];
  const step1AdvancedFields = Array.isArray(fields?.step1AdvancedFields)
    ? fields?.step1AdvancedFields
    : [];
  const officeDetailsFields = Array.isArray(fields?.officeDetailsFields)
    ? fields?.officeDetailsFields
    : [];
  const memberDetailsFields = Array.isArray(fields?.memberDetailsFields)
    ? fields?.memberDetailsFields
    : [];

  const [showAdvanced, setShowAdvanced] = useState(false);
  const [formData, setFormData] = useState<Record<string, string>>({});
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [openSteps, setOpenSteps] = useState<{
    1: boolean;
    2: boolean;
    3: boolean;
  }>({
    1: true,
    2: false,
    3: false,
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [submitSuccess, setSubmitSuccess] = useState(false);
  const [submitSuccessMessage, setSubmitSuccessMessage] = useState<string>(
    configuredSuccessMessage || UITexts.formSubmitSuccessText,
  );
  const [searchResults, setSearchResults] = useState<ProviderResult[]>([]);
  const [selectedProviderId, setSelectedProviderId] = useState<string | null>(
    null,
  );
  const [detailsProvider, setDetailsProvider] = useState<ProviderResult | null>(
    null,
  );
  const [showStep2SelectedSummary, setShowStep2SelectedSummary] =
    useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [completedSteps, setCompletedSteps] = useState<{
    1?: boolean;
    2?: boolean;
    3?: boolean;
  }>({});
  const [openOfficeDetails, setOpenOfficeDetails] = useState(true);
  const [openMemberDetails, setOpenMemberDetails] = useState(true);
  const showOfficeDetails = false;
  const autocompleteDebounceRef = useRef<ReturnType<typeof setTimeout> | null>(
    null,
  );
  const [addressSuggestions, setAddressSuggestions] = useState<
    Array<{ description: string; placeId: string }>
  >([]);
  const [showAddressSuggestions, setShowAddressSuggestions] = useState(false);
  const addressFieldContainerRef = useRef<HTMLDivElement | null>(null);
  const addressSuggestionRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const [selectedLocation, setSelectedLocation] = useState<{
    lat: number;
    lng: number;
  } | null>(null);
  const step3Fields = [...officeDetailsFields, ...memberDetailsFields];
  const step3RequiredFieldsForButton = showOfficeDetails
    ? step3Fields
    : memberDetailsFields;
  const isStep3RequiredFieldsFilled = step3RequiredFieldsForButton
    .filter((field) => field.fields?.required)
    .every((field) => {
      const key = toSnakeCase(field.fields?.label ?? "");
      return Boolean(formData[key]?.trim());
    });
  const isAddressField = (field: ContentfulFormField) => {
    const slug = field.fields?.slug?.toLowerCase() ?? "";
    const label = field.fields?.label?.toLowerCase() ?? "";
    return (
      slug.includes(MEMBER_TRANSFER_TEXTS.valueAddress) ||
      label.includes(MEMBER_TRANSFER_TEXTS.valueAddress)
    );
  };

  const searchTypeField = step1BasicFields.find(
    (f) =>
      f.fields?.fieldType?.toLowerCase() === MEMBER_TRANSFER_TEXTS.valueRadio ||
      f.fields?.slug === MEMBER_TRANSFER_TEXTS.slugSearchType,
  );
  const searchTypeKey = toSnakeCase(searchTypeField?.fields?.label ?? "");
  const selectedSearchType = formData[searchTypeKey] || "";
  const resultsPerPage = 3;

  useEffect(() => {
    if (!searchTypeField) return;
    if (selectedSearchType) return;
    const firstOption = searchTypeField.fields?.options?.[0];
    if (firstOption) {
      setFormData((prev) => ({ ...prev, [searchTypeKey]: firstOption }));
    }
  }, [searchTypeField, searchTypeKey, selectedSearchType]);

  const visibleStep1Fields = useMemo(() => {
    if (!selectedSearchType) return step1BasicFields;
    const searchLower = selectedSearchType.toLowerCase();
    return step1BasicFields.filter((field) => {
      const type = field.fields?.fieldType?.toLowerCase();
      if (type === MEMBER_TRANSFER_TEXTS.valueRadio) return true;
      const label = (field.fields?.label || "").toLowerCase();
      const isZipField =
        label.includes(MEMBER_TRANSFER_TEXTS.valueZip) ||
        label.includes(MEMBER_TRANSFER_TEXTS.valuePostal);
      const isCityField = label.includes(MEMBER_TRANSFER_TEXTS.valueCity);
      if (isZipField)
        return searchLower.includes(MEMBER_TRANSFER_TEXTS.valueZip);
      if (isCityField)
        return searchLower.includes(MEMBER_TRANSFER_TEXTS.valueCity);
      return true;
    });
  }, [step1BasicFields, selectedSearchType]);
  const step1RequiredFieldsForButton = [
    ...visibleStep1Fields,
    ...(showAdvanced ? step1AdvancedFields : []),
  ];
  const isStep1RequiredFieldsFilled = step1RequiredFieldsForButton
    .filter((field) => field.fields?.required)
    .every((field) => {
      const key = toSnakeCase(field.fields?.label ?? "");
      return Boolean(formData[key]?.trim());
    });

  const renderRichText = (value?: string | Document) => {
    if (!value) return null;
    return typeof value === "string" ? value : documentToReactComponents(value);
  };

  const handleFieldChange = (field: ContentfulFormField, value: string) => {
    const key = toSnakeCase(field.fields?.label ?? "");
    setFormData((prev) => ({ ...prev, [key]: value }));
    setFormErrors((prev) => ({ ...prev, [key]: "" }));
  };

  const validateFields = (fieldList: ContentfulFormField[]) => {
    const errors: Record<string, string> = {};
    fieldList.forEach((f: ContentfulFormField) => {
      const fieldKey = toSnakeCase(f.fields?.label ?? "");
      const rawValue = formData[fieldKey];
      const normalizedValue =
        typeof rawValue === "string" ? rawValue.trim() : "";
      if (f.fields?.required && !normalizedValue) {
        errors[fieldKey] = UITexts.requiredError;
      }
    });
    setFormErrors(errors);
    return errors;
  };

  const addressField = useMemo(
    () => step1BasicFields.find(isAddressField),
    [step1BasicFields],
  );
  const addressFieldKey = useMemo(
    () => toSnakeCase(addressField?.fields?.label ?? ""),
    [addressField],
  );

  const geocodeAddress = (
    address: string,
  ): Promise<{ lat: number; lng: number } | null> => {
    return fetch(
      `/api/maps?action=geocode&address=${encodeURIComponent(address)}`,
    )
      .then(async (response) => {
        if (!response.ok) return null;
        const json = (await response.json()) as { lat?: number; lng?: number };
        if (typeof json.lat !== "number" || typeof json.lng !== "number")
          return null;
        return { lat: json.lat, lng: json.lng };
      })
      .catch(() => null);
  };

  const reverseGeocodeLocation = (
    lat: number,
    lng: number,
  ): Promise<string | null> => {
    return fetch(`/api/maps?action=reverse-geocode&lat=${lat}&lng=${lng}`)
      .then(async (response) => {
        if (!response.ok) return null;
        const json = (await response.json()) as { address?: string };
        return json.address ?? null;
      })
      .catch(() => null);
  };

  const fetchAddressSuggestions = async (value: string) => {
    const query = value.trim();
    if (query.length < 3) {
      setAddressSuggestions([]);
      setShowAddressSuggestions(false);
      return;
    }

    const response = await fetch(
      `/api/maps?action=autocomplete&input=${encodeURIComponent(query)}`,
    );
    if (!response.ok) {
      setAddressSuggestions([]);
      setShowAddressSuggestions(false);
      return;
    }

    const json = (await response.json()) as {
      suggestions?: Array<{ description: string; placeId: string }>;
    };
    setAddressSuggestions(
      Array.isArray(json.suggestions) ? json.suggestions : [],
    );
    setShowAddressSuggestions(true);
  };

  const handleAddressInputChange = (
    field: ContentfulFormField,
    value: string,
  ) => {
    setSelectedLocation(null);
    handleFieldChange(field, value);
    if (field.sys?.id !== addressField?.sys?.id) return;

    if (autocompleteDebounceRef.current) {
      globalThis.clearTimeout(autocompleteDebounceRef.current);
    }
    autocompleteDebounceRef.current = globalThis.setTimeout(() => {
      void fetchAddressSuggestions(value);
    }, 250);
  };

  const handleAddressSuggestionSelect = async (
    description: string,
    placeId: string,
  ) => {
    if (!addressFieldKey) return;

    setShowAddressSuggestions(false);
    setAddressSuggestions([]);

    const response = await fetch(
      `/api/maps?action=details&placeId=${encodeURIComponent(placeId)}`,
    );
    if (!response.ok) {
      setFormData((prev) => ({ ...prev, [addressFieldKey]: description }));
      return;
    }

    const json = (await response.json()) as {
      formattedAddress?: string;
      location?: { lat?: number; lng?: number };
    };
    const formattedAddress = json.formattedAddress ?? description;
    const location = json.location;

    setFormData((prev) => ({ ...prev, [addressFieldKey]: formattedAddress }));
    if (
      typeof location?.lat === "number" &&
      typeof location?.lng === "number"
    ) {
      setSelectedLocation({ lat: location.lat, lng: location.lng });
    }
  };

  useEffect(() => {
    return () => {
      if (autocompleteDebounceRef.current) {
        globalThis.clearTimeout(autocompleteDebounceRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!submitSuccess) return;
    globalThis.requestAnimationFrame(() => {
      const successAnchor = document.getElementById(
        "member-transfer-success-card",
      );
      successAnchor?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  }, [submitSuccess]);

  const handleUseCurrentLocation = async (field: ContentfulFormField) => {
    if (typeof navigator === "undefined" || !navigator.geolocation) return;
    const key = toSnakeCase(field.fields?.label ?? "");

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const lat = position.coords.latitude;
        const lng = position.coords.longitude;
        setSelectedLocation({ lat, lng });

        const formattedAddress = await reverseGeocodeLocation(lat, lng);
        if (formattedAddress) {
          setFormData((prev) => ({ ...prev, [key]: formattedAddress }));
          setFormErrors((prev) => ({ ...prev, [key]: "" }));
          return;
        }

        setFormData((prev) => ({
          ...prev,
          [key]: `${lat.toFixed(6)}, ${lng.toFixed(6)}`,
        }));
        setFormErrors((prev) => ({ ...prev, [key]: "" }));
      },
      () => {
        setFormErrors((prev) => ({
          ...prev,
          [key]: MEMBER_TRANSFER_TEXTS.locationUnavailable,
        }));
      },
      MEMBER_TRANSFER_GEOLOCATION_OPTIONS,
    );
  };

  const applySearchCoordinates = async (
    payload: SearchPayload,
    searchFields: ContentfulFormField[],
  ) => {
    if (selectedLocation) {
      payload.latitude = selectedLocation.lat;
      payload.longitude = selectedLocation.lng;
      return;
    }

    const addressField = searchFields.find(isAddressField);
    const addressKey = addressField
      ? toSnakeCase(addressField.fields?.label ?? "")
      : "";
    const addressValue = addressKey ? formData[addressKey] : "";
    const geocoded = addressValue ? await geocodeAddress(addressValue) : null;
    if (!geocoded) return;

    payload.latitude = geocoded.lat;
    payload.longitude = geocoded.lng;
  };

  const fetchProviders = async (url: string, payload: SearchPayload) => {
    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...payload }),
    });

    if (!response.ok) {
      throw new Error(
        `${MEMBER_TRANSFER_TEXTS.searchFailed}: ${response.status}`,
      );
    }

    const json = (await response.json()) as ProviderSearchResponse;
    return Array.isArray(json) ? json.map(normalizeProvider) : [];
  };

  const handleSearch = async () => {
    const searchFields = [
      ...visibleStep1Fields,
      ...(showAdvanced ? step1AdvancedFields : []),
    ];
    const errors = validateFields(searchFields);
    if (Object.keys(errors).length > 0) return;
    setSubmitError("");

    if (!searchUrl) {
      setSubmitError(UITexts.errorFormTryAgain);
      return;
    }

    const payload = buildSearchPayload(searchFields, formData);
    if (Object.keys(payload).length === 0) {
      setSubmitError(UITexts.requiredError);
      return;
    }
    await applySearchCoordinates(payload, searchFields);
    payload.network_id = MEMBER_TRANSFER_DEFAULT_NETWORK_ID;

    try {
      setIsSubmitting(true);
      setSearchResults([]);
      setSelectedProviderId(null);
      setShowStep2SelectedSummary(false);
      const normalized = await fetchProviders(searchUrl, payload);
      setSearchResults(normalized);
      setCurrentPage(1);
      setCompletedSteps((prev) => ({ ...prev, 1: true }));
      setOpenSteps({ 1: false, 2: true, 3: false });
    } catch {
      setSubmitError(UITexts.errorFormTryAgain);
    } finally {
      setIsSubmitting(false);
    }
  };

  const submitFinal = async () => {
    const fieldsToValidate = showOfficeDetails
      ? step3Fields
      : memberDetailsFields;
    const errors = validateFields(fieldsToValidate);
    if (Object.keys(errors).length > 0) return;

    const apiUrl = step3SubmitBtn?.fields?.link?.[0]?.fields?.url ?? "";
    if (!apiUrl) {
      setFormErrors((prev) => ({
        ...prev,
        api: UITexts.formSubmitFailureText,
      }));
      return;
    }

    setIsSubmitting(true);
    setSubmitSuccess(false);
    setSubmitSuccessMessage(
      configuredSuccessMessage || UITexts.formSubmitSuccessText,
    );

    const deviceType = getDeviceType();
    const sourceChannel = getSourceChannel(deviceType);
    const slug = fields?.slug ?? MEMBER_TRANSFER_TEXTS.defaultFormSlug;

    const payload = {
      slug,
      formType: slug,
      sourceChannel,
      deviceType,
      formDataJson: JSON.stringify(pickStep3FormData(step3Fields, formData)),
      apiurl: apiUrl,
    };

    const dateFieldKey = step3Fields
      .filter(
        (field) =>
          field.fields?.fieldType === UITexts.Date &&
          field.fields?.helperText === UITexts.todaysDate,
      )
      .map((field) => field.fields?.label)
      .filter((label): label is string => Boolean(label))
      .map((label) => toSnakeCase(label));

    try {
      const submitResponse = await callSubmitAPI(payload);
      setFormData((prev) => {
        const newData: Record<string, string> = {};
        dateFieldKey.forEach((key) => {
          newData[key] = prev[key];
        });
        return newData;
      });
      setFormErrors({});
      handleCancel();
      setSubmitSuccessMessage(
        configuredSuccessMessage ||
          submitResponse.message ||
          UITexts.formSubmitSuccessText,
      );
      setSubmitSuccess(true);
      setCompletedSteps((prev) => ({ ...prev, 3: true }));
      setTimeout(
        () => setSubmitSuccess(false),
        MEMBER_TRANSFER_SUBMIT_SUCCESS_TIMEOUT_MS,
      );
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
  };

  const handleCancel = () => {
    setFormData({});
    setFormErrors({});
    setShowAdvanced(false);
    setSubmitError("");
    setAddressSuggestions([]);
    setShowAddressSuggestions(false);
    setSearchResults([]);
    setSelectedProviderId(null);
    setDetailsProvider(null);
    setShowStep2SelectedSummary(false);
    setCurrentPage(1);
    setCompletedSteps({});
    setOpenSteps({ 1: true, 2: false, 3: false });
    setOpenOfficeDetails(true);
    setOpenMemberDetails(true);
  };

  const handleCloseSuccess = () => {
    setSubmitSuccess(false);
  };

  const renderField = (field: ContentfulFormField) => {
    const key = toSnakeCase(field.fields?.label ?? "");
    const colSize = getColSize(field.fields?.width);
    const isStep1Address =
      step1BasicFields.some((f) => f.sys?.id === field.sys?.id) &&
      isAddressField(field);
    if (isAddressField(field)) {
      return (
        <div
          key={field.sys?.id ?? key}
          className={`${colSize} transfer-address-field`}
          ref={isStep1Address ? addressFieldContainerRef : undefined}
        >
          <label className="transfer-address-label d-block">
            {field.fields?.label}
          </label>
          <input
            type="text"
            className={`form-control input-field-style transfer-address-input ${formErrors[key] ? "is-invalid" : ""}`}
            placeholder={field.fields?.placeholder ?? ""}
            value={formData[key] ?? ""}
            autoComplete="off"
            onFocus={() => {
              if (addressSuggestions.length > 0) {
                setShowAddressSuggestions(true);
              }
            }}
            onBlur={(e) => {
              const nextFocus = e.relatedTarget as Node | null;
              if (
                nextFocus &&
                addressFieldContainerRef.current?.contains(nextFocus)
              ) {
                return;
              }
              setShowAddressSuggestions(false);
            }}
            onChange={(e) => handleAddressInputChange(field, e.target.value)}
            onKeyDown={(e) => {
              if (!isStep1Address) return;

              if (e.key === "ArrowDown" && addressSuggestions.length > 0) {
                e.preventDefault();
                addressSuggestionRefs.current[0]?.focus();
                return;
              }

              if (e.key === "Enter" && addressSuggestions.length > 0) {
                e.preventDefault();
                const firstSuggestion = addressSuggestions[0];
                if (firstSuggestion) {
                  void handleAddressSuggestionSelect(
                    firstSuggestion.description,
                    firstSuggestion.placeId,
                  );
                }
                return;
              }

              if (e.key === "Escape") {
                e.preventDefault();
                setShowAddressSuggestions(false);
              }
            }}
          />
          {isStep1Address &&
            showAddressSuggestions &&
            addressSuggestions.length > 0 && (
              <div className="transfer-address-suggestions">
                {addressSuggestions.map((suggestion, index) => (
                  <button
                    key={suggestion.placeId}
                    type="button"
                    className="transfer-address-suggestion-item"
                    ref={(el) => {
                      addressSuggestionRefs.current[index] = el;
                    }}
                    onMouseDown={(event) => {
                      event.preventDefault();
                      void handleAddressSuggestionSelect(
                        suggestion.description,
                        suggestion.placeId,
                      );
                    }}
                    onKeyDown={(event) => {
                      if (event.key === "ArrowDown") {
                        event.preventDefault();
                        const nextIndex = Math.min(
                          index + 1,
                          addressSuggestions.length - 1,
                        );
                        addressSuggestionRefs.current[nextIndex]?.focus();
                        return;
                      }

                      if (event.key === "ArrowUp") {
                        event.preventDefault();
                        if (index === 0) {
                          const input =
                            addressFieldContainerRef.current?.querySelector(
                              ".transfer-address-input",
                            ) as HTMLInputElement | null;
                          input?.focus();
                        } else {
                          addressSuggestionRefs.current[index - 1]?.focus();
                        }
                        return;
                      }

                      if (event.key === "Enter" || event.key === " ") {
                        event.preventDefault();
                        void handleAddressSuggestionSelect(
                          suggestion.description,
                          suggestion.placeId,
                        );
                        return;
                      }

                      if (event.key === "Escape") {
                        event.preventDefault();
                        setShowAddressSuggestions(false);
                        const input =
                          addressFieldContainerRef.current?.querySelector(
                            ".transfer-address-input",
                          ) as HTMLInputElement | null;
                        input?.focus();
                      }
                    }}
                  >
                    {suggestion.description}
                  </button>
                ))}
              </div>
            )}
          {isStep1Address && (
            <button
              type="button"
              className="transfer-current-location-link"
              onClick={() => {
                void handleUseCurrentLocation(field);
              }}
            >
              {MEMBER_TRANSFER_TEXTS.useCurrentLocation}
            </button>
          )}
          {formErrors[key] && (
            <div className="text-danger small mt-1">{formErrors[key]}</div>
          )}
        </div>
      );
    }
    return (
      <div key={field.sys?.id ?? key} className={colSize}>
        <InputField
          field={field.fields}
          value={formData[key] ?? ""}
          onChange={(val) => handleFieldChange(field, val)}
        />
        {formErrors[key] && (
          <div className="text-danger small mt-1">{formErrors[key]}</div>
        )}
      </div>
    );
  };

  const renderRadioField = (field: ContentfulFormField) => {
    const key = toSnakeCase(field.fields?.label ?? "");
    const options = field.fields?.options ?? [];
    return (
      <div key={field.sys?.id ?? key} className="col-12">
        <label className="field-title d-block">{field.fields?.label}</label>
        <div className="d-flex gap-4 mt-3 flex-wrap">
          {options.map((opt, idx) => (
            <div className="form-check" key={`${key}-${opt}-${idx}`}>
              <input
                className="form-check-input"
                type="radio"
                name={key}
                id={`${key}-${idx}`}
                value={opt}
                checked={formData[key] === opt}
                onChange={(e) => handleFieldChange(field, e.target.value)}
              />
              <label className="form-check-label" htmlFor={`${key}-${idx}`}>
                {opt}
              </label>
            </div>
          ))}
        </div>
      </div>
    );
  };

  const step1Buttons = Array.isArray(fields?.step1Buttons)
    ? fields?.step1Buttons
    : [];
  const step2Buttons = Array.isArray(fields?.step2Buttons)
    ? fields?.step2Buttons
    : [];
  const step3Buttons = Array.isArray(fields?.step3Buttons)
    ? fields?.step3Buttons
    : [];
  const step1SearchBtn = step1Buttons.find((b) =>
    b.fields?.slug?.includes(MEMBER_TRANSFER_TEXTS.slugSearch),
  );
  const step1AdvanceBtn = step1Buttons.find((b) =>
    b.fields?.slug?.includes(MEMBER_TRANSFER_TEXTS.slugAdvance),
  );
  const step1CancelBtn = step1Buttons.find((b) =>
    b.fields?.slug?.includes(MEMBER_TRANSFER_TEXTS.slugCancel),
  );
  const step2SaveBtn = step2Buttons.find((b) =>
    b.fields?.slug?.includes(MEMBER_TRANSFER_TEXTS.slugSave),
  );
  const step2CancelBtn = step2Buttons.find((b) =>
    b.fields?.slug?.includes(MEMBER_TRANSFER_TEXTS.slugCancel),
  );
  const step3SubmitBtn = step3Buttons.find((b) =>
    b.fields?.slug?.includes(MEMBER_TRANSFER_TEXTS.slugSubmit),
  );
  const step3ResetBtn = step3Buttons.find((b) =>
    b.fields?.slug?.includes(MEMBER_TRANSFER_TEXTS.slugReset),
  );
  const searchUrl = step1SearchBtn?.fields?.link?.[0]?.fields?.url ?? "";
  const completedStepIconUrl = getSafeImageSrc(
    fields?.completedStepIcon?.fields?.file?.url,
  );
  const necessaryIcons = Array.isArray(fields?.necessaryIcons)
    ? fields.necessaryIcons
    : [];
  const submitCard = submitCardFromSuccessField ?? fields?.cards?.[0]?.fields;
  const successIcon = submitCard?.icons?.[0]?.fields?.icon?.fields;
  const successCardTitle = submitCard?.title ?? submitSuccessMessage;
  const successCardSubTitle = submitCard?.subTitle ?? submitCard?.content;
  const successCardIconUrl = successIcon?.file?.url;
  const successCardIconTitle = successIcon?.title ?? UITexts.successIcon;
  const acceptingIconUrl = getSafeImageSrc(
    necessaryIcons.find((icon) => {
      const title = icon.fields?.title?.toLowerCase() ?? "";
      return (
        title.includes(MEMBER_TRANSFER_TEXTS.iconAcceptingLegacy) ||
        title.includes(MEMBER_TRANSFER_TEXTS.iconAccepting)
      );
    })?.fields?.file?.url,
  );
  const notAcceptingIconUrl = getSafeImageSrc(
    necessaryIcons.find((icon) => {
      const title = icon.fields?.title?.toLowerCase() ?? "";
      return title.includes(MEMBER_TRANSFER_TEXTS.iconNotAccepting);
    })?.fields?.file?.url,
  );
  const greenCheckIconUrl = getSafeImageSrc(
    necessaryIcons.find((icon) => {
      const title = icon.fields?.title?.toLowerCase() ?? "";
      return title.includes("check");
    })?.fields?.file?.url,
  );
  const selectedProvider =
    searchResults.find((provider) => provider.id === selectedProviderId) ??
    null;
  const step1FieldKeys = useMemo(
    () =>
      new Set(
        [...step1BasicFields, ...step1AdvancedFields]
          .map((field) => toSnakeCase(field.fields?.label ?? ""))
          .filter((key) => key.length > 0),
      ),
    [step1BasicFields, step1AdvancedFields],
  );
  const allStepsCompleted = Boolean(
    completedSteps[1] && completedSteps[2] && completedSteps[3],
  );

  const totalPages = Math.ceil(searchResults.length / resultsPerPage);
  const startIndex = (currentPage - 1) * resultsPerPage;
  const endIndex = startIndex + resultsPerPage;
  const currentResults = searchResults.slice(startIndex, endIndex);

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
  };

  useEffect(() => {
    if (totalPages > 0 && currentPage > totalPages) {
      setCurrentPage(1);
    }
  }, [currentPage, totalPages]);

  const handleSelectProvider = (provider: ProviderResult) => {
    setSelectedProviderId(provider.id);
    setShowStep2SelectedSummary(true);
    applyOfficeDetails(
      provider,
      officeDetailsFields,
      setFormData,
      step1FieldKeys,
    );
  };

  const handleChangeSelectedProvider = () => {
    setShowStep2SelectedSummary(false);
    setCompletedSteps((prev) => ({ ...prev, 2: false }));
    setOpenSteps((prev) => ({ ...prev, 3: false }));
  };

  const openProviderDetails = (provider: ProviderResult) => {
    setDetailsProvider(provider);
  };

  const closeProviderDetails = () => {
    setDetailsProvider(null);
  };

  const handleStep2SaveContinue = () => {
    if (!selectedProviderId) return;
    setCompletedSteps((prev) => ({ ...prev, 2: true }));
    setOpenSteps({ 1: false, 2: false, 3: true });
  };

  const step2ResultsContent = (() => {
    if (searchResults.length === 0) {
      return (
        <div className="transfer-table-empty">
          {renderRichText(fields?.step2EmptyMessage)}
        </div>
      );
    }

    if (showStep2SelectedSummary && selectedProvider) {
      return (
        <div className="transfer-selected-card">
          <div className="transfer-selected-main">
            {greenCheckIconUrl && (
              <Image
                src={greenCheckIconUrl}
                alt={UITexts.completed}
                width={SIZE.twentyFour}
                height={SIZE.twentyFour}
                className="transfer-selected-check"
              />
            )}
            <div className="transfer-selected-content">
              <div className="transfer-result-name">
                {selectedProvider.name}
              </div>
              <div className="transfer-result-body">
                <div className="transfer-result-office text-body">
                  {selectedProvider.officeName}
                </div>
                <div className="transfer-result-address text-body">
                  {selectedProvider.officeAddress1}
                  {selectedProvider.officeCity
                    ? `, ${selectedProvider.officeCity}`
                    : ""}{" "}
                  {selectedProvider.officeState} {selectedProvider.officeZip}
                </div>
                <div className="text-body">{selectedProvider.contactPhone}</div>
              </div>
            </div>
            <button
              type="button"
              className="transfer-change-link"
              onClick={handleChangeSelectedProvider}
            >
              {MEMBER_TRANSFER_TEXTS.change}
            </button>
          </div>
        </div>
      );
    }

    return (
      <div className="transfer-results-list">
        {currentResults.map((provider) => {
          const isSelected = selectedProviderId === provider.id;
          const statusIconUrl = provider.acceptingNewPatients
            ? acceptingIconUrl
            : notAcceptingIconUrl;
          return (
            <div
              key={provider.id}
              className={`transfer-result-card ${isSelected ? "selected" : ""}`}
            >
              <div className="transfer-result-header">
                <div className="transfer-result-name">{provider.name}</div>
                <div className="transfer-result-tags">
                  {provider.distanceMiles && (
                    <span className="transfer-tag">
                      {provider.distanceMiles} {MEMBER_TRANSFER_TEXTS.miles}
                    </span>
                  )}
                  <span
                    className={`transfer-tag ${provider.acceptingNewPatients ? "ok" : "warn"}`}
                  >
                    {statusIconUrl && (
                      <Image
                        src={statusIconUrl}
                        alt=""
                        width={SIZE.sixteen}
                        height={SIZE.sixteen}
                        className="transfer-tag-icon"
                      />
                    )}
                    {provider.acceptingNewPatients
                      ? MEMBER_TRANSFER_TEXTS.acceptingNewPatients
                      : MEMBER_TRANSFER_TEXTS.notAcceptingNewPatients}
                  </span>
                </div>
              </div>
              <div className="transfer-result-body">
                <div className="transfer-result-office text-body">
                  {provider.officeName}
                </div>
                <div className="transfer-result-address text-body">
                  {provider.officeAddress1}
                  {provider.officeCity ? `, ${provider.officeCity}` : ""}{" "}
                  {provider.officeState} {provider.officeZip}
                </div>
                <div className="text-body">{provider.contactPhone}</div>
              </div>
              <div className="transfer-result-footer">
                <button
                  type="button"
                  className="transfer-result-select-btn"
                  onClick={() => handleSelectProvider(provider)}
                >
                  <span className="transfer-result-select">
                    <span
                      className={`transfer-radio ${isSelected ? "selected" : ""}`}
                      aria-hidden="true"
                    />
                    {isSelected ? "Selected" : MEMBER_TRANSFER_TEXTS.select}
                  </span>
                </button>
                <button
                  type="button"
                  className="transfer-result-details"
                  onClick={() => openProviderDetails(provider)}
                >
                  {MEMBER_TRANSFER_TEXTS.moreDetails}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    );
  })();

  const toggleStep = (step: 1 | 2 | 3) => {
    if (allStepsCompleted) {
      setOpenSteps((prev) => ({ ...prev, [step]: !prev[step] }));
      return;
    }

    const canOpenStep =
      step === 1 ||
      (step === 2 && Boolean(completedSteps[1])) ||
      (step === 3 && Boolean(completedSteps[2]));
    if (!canOpenStep) return;

    setOpenSteps({ 1: step === 1, 2: step === 2, 3: step === 3 });
  };

  return renderMemberTransferView({
    fields,
    openSteps,
    toggleStep,
    completedSteps,
    completedStepIconUrl,
    visibleStep1Fields,
    renderRadioField,
    renderField,
    showAdvanced,
    step1AdvancedFields,
    setShowAdvanced,
    step1AdvanceBtn,
    step1SearchBtn,
    step1CancelBtn,
    isStep1RequiredFieldsFilled,
    isSubmitting,
    handleSearch,
    handleCancel,
    submitError,
    searchResults,
    detailsProvider,
    isDetailsModalOpen: Boolean(detailsProvider),
    acceptingIconUrl,
    notAcceptingIconUrl,
    openProviderDetails,
    closeProviderDetails,
    showStep2SelectedSummary,
    step2ResultsContent,
    selectedProvider,
    totalPages,
    currentPage,
    handlePageChange,
    handleStep2SaveContinue,
    selectedProviderId,
    step2SaveBtn,
    step2CancelBtn,
    openOfficeDetails,
    setOpenOfficeDetails,
    showOfficeDetails,
    officeDetailsFields,
    openMemberDetails,
    setOpenMemberDetails,
    memberDetailsFields,
    step3SubmitBtn,
    step3ResetBtn,
    isStep3RequiredFieldsFilled,
    submitFinal,
    formErrors,
    submitSuccess,
    submitSuccessMessage,
    handleCloseSuccess,
    successCardTitle,
    successCardSubTitle,
    successCardIconUrl,
    successCardIconTitle,
  });
}

function renderMemberTransferView(
  view: MemberTransferViewModel,
): React.ReactElement {
  const {
    fields,
    openSteps,
    toggleStep,
    completedSteps,
    completedStepIconUrl,
    visibleStep1Fields,
    renderRadioField,
    renderField,
    showAdvanced,
    step1AdvancedFields,
    setShowAdvanced,
    step1AdvanceBtn,
    step1SearchBtn,
    step1CancelBtn,
    isStep1RequiredFieldsFilled,
    isSubmitting,
    handleSearch,
    handleCancel,
    submitError,
    searchResults,
    detailsProvider,
    isDetailsModalOpen,
    acceptingIconUrl,
    notAcceptingIconUrl,
    closeProviderDetails,
    showStep2SelectedSummary,
    step2ResultsContent,
    totalPages,
    currentPage,
    handlePageChange,
    handleStep2SaveContinue,
    selectedProviderId,
    step2SaveBtn,
    step2CancelBtn,
    openOfficeDetails,
    setOpenOfficeDetails,
    showOfficeDetails,
    officeDetailsFields,
    openMemberDetails,
    setOpenMemberDetails,
    memberDetailsFields,
    step3SubmitBtn,
    step3ResetBtn,
    isStep3RequiredFieldsFilled,
    submitFinal,
    formErrors,
    submitSuccess,
    handleCloseSuccess,
    successCardTitle,
    successCardSubTitle,
    successCardIconUrl,
    successCardIconTitle,
  } = view;

  return (
    <div className="container-xxl member-transfer">
      <div className="px-md-3 px-1">
        {fields?.pageTitle && (
          <h1 className="text-primary page-heading pt-0 p-60 fw-semibold text-styles text-h1 main-title">
            {fields.pageTitle}
          </h1>
        )}
        {fields?.description && (
          <div className="text-body main-subtitle">
            {documentToReactComponents(fields.description)}
          </div>
        )}
        {submitSuccess && (
          <div id="member-transfer-success-card">
            <SuccessMessageCard
              title={successCardTitle}
              subTitle={successCardSubTitle}
              iconUrl={successCardIconUrl}
              iconTitle={successCardIconTitle}
              onClose={handleCloseSuccess}
            />
          </div>
        )}

        <form onSubmit={(e) => e.preventDefault()}>
          <section className={`transfer-step `}>
            <button
              type="button"
              className={`transfer-step-toggle ${openSteps[1] ? "acc-open" : ""}`}
              onClick={() => toggleStep(1)}
              aria-expanded={openSteps[1]}
            >
              <span className="transfer-step-label">
                <span className="transfer-step-title fw-semibold">
                  {fields?.step1Title}
                </span>
                {completedSteps[1] && completedStepIconUrl && (
                  <Image
                    src={completedStepIconUrl}
                    alt={UITexts.completed}
                    width={SIZE.twentyFour}
                    height={SIZE.twentyFour}
                    className="transfer-step-complete-icon ms-2"
                  />
                )}
              </span>
              <span
                className={`transfer-chevron ${openSteps[1] ? "open" : ""}`}
                aria-hidden="true"
              />
            </button>
            {openSteps[1] && (
              <div className="transfer-step-body">
                <div className="row g-3">
                  {visibleStep1Fields.map((field) =>
                    field.fields?.fieldType?.toLowerCase() ===
                    MEMBER_TRANSFER_TEXTS.valueRadio
                      ? renderRadioField(field)
                      : renderField(field),
                  )}
                  {showAdvanced && (
                    <>
                      <hr />
                      <div className="d-flex align-items-center justify-content-between mt-3">
                        <p className="customh3 additional-filters-title mb-0">
                          {MEMBER_TRANSFER_TEXTS.additionalFilters}
                        </p>
                        <button
                          type="button"
                          className="additional-filters-close"
                          onClick={() => setShowAdvanced(false)}
                        >
                          {MEMBER_TRANSFER_TEXTS.close}
                        </button>
                      </div>
                      {step1AdvancedFields.map((field) => renderField(field))}
                    </>
                  )}
                </div>

                <div className="d-flex gap-3  advance-btn">
                  {step1AdvanceBtn && !showAdvanced && (
                    <button
                      type="button"
                      className="app-btn app-btn--outline rounded-5 btn-styles"
                      onClick={() => setShowAdvanced((prev) => !prev)}
                    >
                      {step1AdvanceBtn.fields?.title}
                    </button>
                  )}
                </div>
                <hr />
                <div className="d-flex gap-3 btn-section flex-wrap">
                  {step1SearchBtn && (
                    <button
                      type="button"
                      className="app-btn app-btn--primary rounded-5 btn-styles"
                      disabled={isSubmitting || !isStep1RequiredFieldsFilled}
                      onClick={handleSearch}
                    >
                      {step1SearchBtn.fields?.title}
                    </button>
                  )}
                  {step1CancelBtn && (
                    <button
                      type="button"
                      className="app-btn app-btn--outline rounded-5 btn-styles"
                      onClick={handleCancel}
                    >
                      {step1CancelBtn.fields?.title}
                    </button>
                  )}
                </div>
                {submitError && (
                  <div className="text-danger small mt-2">{submitError}</div>
                )}
              </div>
            )}
          </section>

          <section className={`transfer-step`}>
            <button
              type="button"
              className={`transfer-step-toggle ${openSteps[2] ? "acc-open" : ""}`}
              onClick={() => toggleStep(2)}
              aria-expanded={openSteps[2]}
            >
              <span className="transfer-step-label">
                <span className="transfer-step-title fw-semibold">
                  {fields?.step2Title}
                </span>
                {completedSteps[2] && completedStepIconUrl && (
                  <Image
                    src={completedStepIconUrl}
                    alt={UITexts.completed}
                    width={SIZE.twentyFour}
                    height={SIZE.twentyFour}
                    className="transfer-step-complete-icon ms-2"
                  />
                )}
              </span>
              <span
                className={`transfer-chevron ${openSteps[2] ? "open" : ""}`}
                aria-hidden="true"
              />
            </button>
            {openSteps[2] && (
              <div className="transfer-step-body">
                <div className="transfer-results">
                  {!showStep2SelectedSummary && (
                    <div className="transfer-results-count">
                      {searchResults.length}
                      {searchResults.length === 1
                        ? MEMBER_TRANSFER_TEXTS.dentistSingular
                        : MEMBER_TRANSFER_TEXTS.dentistPlural}
                      {MEMBER_TRANSFER_TEXTS.found}
                    </div>
                  )}
                  {step2ResultsContent}
                  {!showStep2SelectedSummary && totalPages > 1 && (
                    <div className="d-flex mt-4">
                      <ul className="pagination gap-2 mb-0">
                        {getPaginationRange(currentPage, totalPages).map(
                          (item, index) => {
                            if (item === MEMBER_TRANSFER_TEXTS.ellipsis) {
                              return (
                                <li
                                  key={`ellipsis-${currentPage}-${index}`}
                                  className="page-item disabled"
                                >
                                  <span className="page-link rounded-3">…</span>
                                </li>
                              );
                            }

                            const isActive = currentPage === item;

                            return (
                              <li key={item} className="page-item">
                                <button
                                  type="button"
                                  onClick={() =>
                                    handlePageChange(item as number)
                                  }
                                  className={`page-link d-flex align-items-center justify-content-center 
                    rounded-3 fw-semibold shadow-none
                    ${isActive ? "custom-page-active text-primary" : "text-secondary"}
                  `}
                                >
                                  {item}
                                </button>
                              </li>
                            );
                          },
                        )}
                      </ul>
                    </div>
                  )}
                  {searchResults.length > 0 && (
                    <>
                      <hr />
                      <div className="d-flex gap-3 flex-wrap">
                        {step2SaveBtn && (
                          <button
                            type="button"
                            className="app-btn app-btn--primary rounded-5 btn-styles"
                            disabled={!selectedProviderId}
                            onClick={handleStep2SaveContinue}
                          >
                            {step2SaveBtn.fields?.title}
                          </button>
                        )}
                        {step2CancelBtn && (
                          <button
                            type="button"
                            className="app-btn app-btn--outline rounded-5 btn-styles"
                            onClick={handleCancel}
                          >
                            {step2CancelBtn.fields?.title}
                          </button>
                        )}
                      </div>
                    </>
                  )}
                </div>
              </div>
            )}
          </section>

          <section className={`transfer-step  bottom-styles`}>
            <button
              type="button"
              className={`transfer-step-toggle ${openSteps[3] ? "acc-open" : ""}`}
              onClick={() => toggleStep(3)}
              aria-expanded={openSteps[3]}
            >
              <span className="transfer-step-label">
                <span className="transfer-step-title fw-semibold">
                  {fields?.step3Title}
                </span>
              </span>
              <span
                className={`transfer-chevron ${openSteps[3] ? "open" : ""}`}
                aria-hidden="true"
              />
            </button>
            {openSteps[3] && (
              <div className="transfer-step-body">
                {showOfficeDetails && (
                  <div className="transfer-subsection">
                    <button
                      type="button"
                      className="transfer-subsection-toggle"
                      onClick={() => setOpenOfficeDetails((prev) => !prev)}
                      aria-expanded={openOfficeDetails}
                    >
                      <span className="transfer-subtitle">
                        {fields?.officeDetailsTitle}
                      </span>
                      <span
                        className={`transfer-chevron ${openOfficeDetails ? "open" : ""}`}
                        aria-hidden="true"
                      />
                    </button>
                    {openOfficeDetails && (
                      <div className="row g-3">
                        {officeDetailsFields.map((field) => renderField(field))}
                      </div>
                    )}
                  </div>
                )}

                <div className="transfer-subsection">
                  <button
                    type="button"
                    className="transfer-subsection-toggle"
                    onClick={() => setOpenMemberDetails((prev) => !prev)}
                    aria-expanded={openMemberDetails}
                  >
                    <span className="transfer-subtitle">
                      {fields?.memberDetailsTitle}
                    </span>
                  </button>
                  {openMemberDetails && (
                    <div className="row g-3">
                      {memberDetailsFields.map((field) => renderField(field))}
                    </div>
                  )}
                </div>

                {fields?.step3BottomText && (
                  <p className="text-body small advance-btn">
                    {fields.step3BottomText}
                  </p>
                )}
                <hr />
                <div className="d-flex gap-3 btn-section flex-wrap">
                  {step3SubmitBtn && (
                    <button
                      type="button"
                      className="app-btn app-btn--primary rounded-5 btn-styles"
                      disabled={isSubmitting || !isStep3RequiredFieldsFilled}
                      onClick={submitFinal}
                    >
                      {step3SubmitBtn.fields?.title}
                    </button>
                  )}
                  {step3ResetBtn && (
                    <button
                      type="button"
                      className="app-btn app-btn--outline rounded-5 btn-styles"
                      onClick={handleCancel}
                    >
                      {step3ResetBtn.fields?.title}
                    </button>
                  )}
                </div>
                {formErrors.api && (
                  <div className="text-danger small mt-2">{formErrors.api}</div>
                )}
              </div>
            )}
          </section>
        </form>
      </div>
      <ProviderDetailsModal
        isOpen={isDetailsModalOpen}
        provider={detailsProvider}
        onClose={closeProviderDetails}
        acceptingIconUrl={acceptingIconUrl}
        notAcceptingIconUrl={notAcceptingIconUrl}
      />
    </div>
  );
}

function normalizeProvider(
  item: ProviderSearchResponse[number],
): ProviderResult {
  const distanceValue =
    typeof item.distance === "number"
      ? item.distance.toFixed(1)
      : (item.distance ?? "");
  const nameParts = [item.fullName, item.providerSuffix]
    .filter(Boolean)
    .join(" ")
    .trim();
  const idParts = [item.providerId, item.officeNumber]
    .filter(Boolean)
    .join("-");

  return {
    id:
      idParts ||
      `${item.fullName ?? MEMBER_TRANSFER_TEXTS.providerFallbackId}-${item.officeNumber ?? MEMBER_TRANSFER_TEXTS.officeFallbackId}`,
    name:
      nameParts || item.fullName || MEMBER_TRANSFER_TEXTS.providerFallbackName,
    officeNumber: item.officeNumber ?? "",
    officeName: item.officeName ?? "",
    officeAddress1: item.officeAddress1 ?? "",
    officeCity: item.officeCity ?? "",
    officeState: item.officeState ?? "",
    officeZip: item.officeZip ?? "",
    contactPhone: item.contactPhone ?? "",
    acceptingNewPatients: Boolean(item.acceptingNewPatients),
    distanceMiles: distanceValue ? `${distanceValue}` : "",
    providerNumber: item.providerNumber ?? "",
    providerNpi: item.providerNpi ?? "",
    providerId: item.providerId?.toString() ?? "",
    rawProvider: item,
  };
}

function applyOfficeDetails(
  provider: ProviderResult,
  fields: ContentfulFormField[],
  setFormData: React.Dispatch<React.SetStateAction<Record<string, string>>>,
  blockedKeys: ReadonlySet<string> = new Set(),
) {
  const mapValueForLabel = (label: string): string | undefined => {
    const normalized = label.toLowerCase();
    if (
      normalized.includes(MEMBER_TRANSFER_OFFICE_DETAIL_LABEL_KEYS.officeNumber)
    )
      return provider.officeNumber;
    if (
      normalized.includes(MEMBER_TRANSFER_OFFICE_DETAIL_LABEL_KEYS.officeName)
    )
      return provider.officeName;
    if (
      normalized.includes(
        MEMBER_TRANSFER_OFFICE_DETAIL_LABEL_KEYS.officeAddress,
      ) ||
      normalized.includes(MEMBER_TRANSFER_OFFICE_DETAIL_LABEL_KEYS.address)
    ) {
      return provider.officeAddress1;
    }
    if (
      normalized.includes(
        MEMBER_TRANSFER_OFFICE_DETAIL_LABEL_KEYS.officeCity,
      ) ||
      normalized === MEMBER_TRANSFER_OFFICE_DETAIL_LABEL_KEYS.city
    ) {
      return provider.officeCity;
    }
    if (
      normalized.includes(
        MEMBER_TRANSFER_OFFICE_DETAIL_LABEL_KEYS.officeState,
      ) ||
      normalized === MEMBER_TRANSFER_OFFICE_DETAIL_LABEL_KEYS.state
    ) {
      return provider.officeState;
    }
    if (
      normalized.includes(MEMBER_TRANSFER_OFFICE_DETAIL_LABEL_KEYS.officeZip) ||
      normalized.includes(MEMBER_TRANSFER_OFFICE_DETAIL_LABEL_KEYS.zip)
    ) {
      return provider.officeZip;
    }
    if (
      normalized.includes(
        MEMBER_TRANSFER_OFFICE_DETAIL_LABEL_KEYS.officePhone,
      ) ||
      normalized.includes(MEMBER_TRANSFER_OFFICE_DETAIL_LABEL_KEYS.phone)
    ) {
      return provider.contactPhone;
    }
    if (
      normalized.includes(
        MEMBER_TRANSFER_OFFICE_DETAIL_LABEL_KEYS.providerNumber,
      )
    )
      return provider.providerNumber;
    if (
      normalized.includes(MEMBER_TRANSFER_OFFICE_DETAIL_LABEL_KEYS.providerNpi)
    )
      return provider.providerNpi;
    if (
      normalized.includes(MEMBER_TRANSFER_OFFICE_DETAIL_LABEL_KEYS.providerId)
    )
      return provider.providerId;
    return undefined;
  };

  setFormData((prev) => {
    const updates: Record<string, string> = { ...prev };
    fields.forEach((field) => {
      const label = field.fields?.label ?? "";
      if (!label) return;
      const key = toSnakeCase(label);
      if (blockedKeys.has(key)) return;
      const value = mapValueForLabel(label);
      if (typeof value === "string" && value.length > 0) {
        updates[key] = value;
      }
    });
    return updates;
  });
}

function pickStep3FormData(
  fields: ContentfulFormField[],
  formData: Record<string, string>,
): Record<string, string> {
  const selected: Record<string, string> = {};
  fields.forEach((field) => {
    const label = field.fields?.label ?? "";
    if (!label) return;
    const key = toSnakeCase(label);
    if (formData[key] !== undefined) {
      selected[key] = formData[key];
    }
  });
  return selected;
}

function parseSearchPayloadValue(
  attr: string,
  rawValue: string,
): SearchPayloadValue | undefined {
  if (MEMBER_TRANSFER_BOOLEAN_SEARCH_ATTRIBUTES.has(attr)) {
    return rawValue === MEMBER_TRANSFER_TEXTS.valueTrue;
  }

  if (MEMBER_TRANSFER_NUMBER_SEARCH_ATTRIBUTES.has(attr)) {
    if (attr === "network_id") {
      const parsed = Number(rawValue.match(/\d+/g)?.at(-1) ?? rawValue);
      return Number.isNaN(parsed) ? rawValue : parsed;
    }
    const parsed = Number(rawValue);
    return Number.isFinite(parsed) ? parsed : rawValue;
  }

  if (attr === "provider_specialty_ids") {
    const nums = rawValue
      .split(",")
      .map((v) => Number(v.trim()))
      .filter((v) => Number.isFinite(v));
    return nums.length > 0 ? nums : undefined;
  }

  if (MEMBER_TRANSFER_ARRAY_SEARCH_ATTRIBUTES.has(attr)) {
    return rawValue
      .split(",")
      .map((v) => v.trim())
      .filter(Boolean);
  }

  return rawValue;
}

function buildSearchPayload(
  fields: ContentfulFormField[],
  formData: Record<string, string>,
): SearchPayload {
  const attributes: SearchPayload = {};

  fields.forEach((field) => {
    const label = (field.fields?.label ?? "").trim().toLowerCase();
    const key = toSnakeCase(field.fields?.label ?? "");
    const rawValue = formData[key];
    if (typeof rawValue !== "string") return;
    const normalizedRawValue = rawValue.trim();
    if (!normalizedRawValue) return;

    const attr = MEMBER_TRANSFER_SEARCH_ATTRIBUTE_MAP[label];
    if (!attr) return;

    const parsedValue = parseSearchPayloadValue(attr, normalizedRawValue);
    if (parsedValue === undefined) return;
    attributes[attr] = parsedValue;
  });

  return attributes;
}
