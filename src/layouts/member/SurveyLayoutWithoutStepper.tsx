"use client";

import { useState, useEffect, useMemo, useCallback, useRef } from "react";
import ADAInputLayout from "../common/ADAInputLayout";
import ConditionalRadioLayout from "../common/ConditionalRadioLayout";
import RadioAndDropdownLayout from "../common/RadioAndDropdownLayout";
import "@/styles/Survey.css";
import {
	SurveyData,
	FormField,
	FormDataRecord,
	FormDataValue,
	Form,
	Section,
	SurveyLayoutProps,
} from "@/types/survey.types";
import { CONTENTFUL_ENDPOINTS, UITexts } from "@/utils/constants";
import "@/styles/NewsSectionLayout.css";
import { callSubmitAPI, logApiError } from "@/services/formSubmit.service";
import SuccessMessageCard from "@/components/common/SuccessMessageCard";
import { getDeviceType, getSourceChannel } from "@/utils/commonHelper";

const initializeForms = (forms: Form[] | undefined, initial: FormDataRecord): void => {
	forms?.forEach((form) => {
		initial[form.fields.slug] = "";
	});
};

const initializeSectionForms = (section: Section, initial: FormDataRecord): void => {
	initializeForms(section.fields.forms, initial);

	section.fields.sections?.forEach((subsection) => {
		initializeForms(subsection.fields.forms, initial);
	});
};

const LANGUAGE_DEPENDENT_FIELDS = new Set<string>([UITexts.selectLanguage, UITexts.Specify, UITexts.readWrite]);

export function getRequiredApiUrl(data: Readonly<SurveyData>): string {
	const firstActionFields = data?.actions?.[0]?.fields as { link?: { fields?: { url?: string } }[] } | undefined;

	const url = firstActionFields?.link?.[0]?.fields?.url;
	return url || "";
}

const hasNonEmptyValue = (value: FormDataValue | undefined): boolean => {
	if (value === undefined || value === null) return false;
	if (typeof value === "boolean") return value;
	if (Array.isArray(value)) {
		return value.some((entry) => entry.trim() !== "");
	}
	if (typeof value === "string") {
		return value.trim() !== "";
	}
	return false;
};

export default function SurveyLayout({ data }: Readonly<SurveyLayoutProps>) {
	const sections = useMemo(() => data?.sections ?? [], [data?.sections]);
	const steps = sections.map((section) => section.fields);

	const [formData, setFormData] = useState<FormDataRecord>({});
	// Errors are validated but only setErrors is used by child components
	const [errors, setErrors] = useState<Record<string, string>>({});
	const [openDropdowns, setOpenDropdowns] = useState<Record<string, boolean>>({});
	const [showSuccessCard, setShowSuccessCard] = useState(false);
	const [isFormValid, setIsFormValid] = useState(false);
	const [isSubmitting, setIsSubmitting] = useState(false);
	const [submitSuccess, setSubmitSuccess] = useState(false);
	const [resetCounter, setResetCounter] = useState(0);
	const successCardRef = useRef<HTMLDivElement | null>(null);
	const [isDirty, setIsDirty] = useState(false);

	const initialFormData = useMemo(() => {
		const initial: FormDataRecord = {};

		sections.forEach((section) => {
			initializeSectionForms(section, initial);
		});

		return initial;
	}, [sections]);

	const languageTriggerValue = formData[UITexts.LanguageTrigger];
	const accessibilityPrefValue = formData[UITexts.accesibilityPref];

	useEffect(() => {
		setFormData((prev) => {
			const updated = { ...prev };

			if (prev[UITexts.LanguageTrigger] === "Yes") {
				updated[UITexts.selectLanguage] = "";
				updated[UITexts.Specify] = "";
				updated[UITexts.readWrite] = "";
			}

			if (prev[UITexts.accesibilityPref] === UITexts.noWrittenFormatText) {
				updated[UITexts.writtenFormat] = "";
			}

			return updated;
		});
	}, [languageTriggerValue, accessibilityPrefValue]);

	useEffect(() => {
		if (
			showSuccessCard &&
			submitSuccess &&
			successCardRef.current &&
			typeof successCardRef.current.scrollIntoView === "function"
		) {
			successCardRef.current.scrollIntoView({
				behavior: "smooth",
				block: "start",
			});
		}
	}, [showSuccessCard, submitSuccess]);

	const validateForm = useCallback(() => {
		const newErrors: Record<string, string> = {};
		let allFieldsFilled = true;

		sections.forEach((section) => {
			const fields = section.fields;

			const validateFormField = (form: { fields: FormField }) => {
				const field = form.fields;

				const languageAnswer = formData[UITexts.LanguageTrigger];
				const selectedLanguage = formData[UITexts.selectLanguage];
				const raceValue = formData[UITexts.race];
				const accessibilityPref = formData[UITexts.accesibilityPref];

				if (LANGUAGE_DEPENDENT_FIELDS.has(field.slug) && languageAnswer === "Yes") {
					return;
				}

				if (field.slug === UITexts.Specify && selectedLanguage !== "Other") {
					return;
				}

				if (field.slug === UITexts.raceOther && raceValue !== "Other") {
					return;
				}

				if (field.slug === UITexts.writtenFormat && accessibilityPref === UITexts.noWrittenFormatText) {
					return;
				}

				const value = formData[field.slug];

				const isConfirmationCheckbox = field.fieldType === UITexts.select && (field.options?.length ?? 0) === 1;

				if (field.required || isConfirmationCheckbox) {
					if (!hasNonEmptyValue(value)) {
						allFieldsFilled = false;
					}
				}

				if (errors[field.slug]) {
					allFieldsFilled = false;
				}
			};

			if (fields?.forms) {
				fields.forms.forEach(validateFormField);
			}
			if (fields.sections) {
				fields.sections.forEach((subsection) => {
					if (subsection.fields.forms) {
						subsection.fields.forms.forEach(validateFormField);
					}
				});
			}
		});

		setIsFormValid(allFieldsFilled && Object.keys(newErrors).length === 0);
	}, [sections, formData, errors]);

	useEffect(() => {
		setFormData(initialFormData);
	}, [initialFormData]);

	// Validate form on formData change
	useEffect(() => {
		validateForm();
	}, [validateForm]);

	const handleChange = (fieldKey: string, value: FormDataValue, error?: string) => {
		setFormData((prev) => ({
			...prev,
			[fieldKey]: value,
		}));
		setIsDirty(true);
		setErrors((prev) => {
			const newErrors = { ...prev };
			if (error) {
				newErrors[fieldKey] = error;
			} else if (hasNonEmptyValue(value)) {
				delete newErrors[fieldKey];
			}
			return newErrors;
		});
	};

	const handleSubmit = () => {
		if (isSubmitting) return;

		if (!isFormValid) return;

		setShowSuccessCard(true);
		submitFinal();
	};
	const apiUrl = getRequiredApiUrl(data) || CONTENTFUL_ENDPOINTS.postForm;

	const slug = data?.slug;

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

		try {
			const isSubmit = await callSubmitAPI(payload);

			if (isSubmit) {
				setSubmitSuccess(true);
				setFormData(initialFormData);
				setErrors({});
				setOpenDropdowns({});
				setIsFormValid(false);
				if (resetButton) {
					setIsDirty(false);
				}
				setResetCounter((prev) => prev + 1);
			}
			setTimeout(() => setSubmitSuccess(false), 5000);
		} catch (error) {
			void logApiError(error, "SurveyLayoutWithoutStepper - submitFinal", {
				slug,
				payload,
			});
			setIsSubmitting(false);
		} finally {
			setIsSubmitting(false);
		}
	}

	const handleReset = () => {
		setFormData(initialFormData);
		setErrors({});
		setShowSuccessCard(false);
		setOpenDropdowns({});
		setIsDirty(false);
		setResetCounter((prev) => prev + 1);
	};

	const handleCloseSuccessCard = () => {
		setShowSuccessCard(false);
	};

	const toggleDropdown = (fieldSlug: string) => {
		setOpenDropdowns((prev) => ({
			...prev,
			[fieldSlug]: !prev[fieldSlug],
		}));
	};

	const closeDropdown = (fieldSlug: string) => {
		setOpenDropdowns((prev) => ({
			...prev,
			[fieldSlug]: false,
		}));
	};

	const resetButton = data.actions?.find((action) => action.fields.slug.includes("reset"));
	const submitButton = data.actions?.find((action) => action.fields.slug.includes("submit"));

	const submitCard = data?.cards?.[0]?.fields;
	const successIcon = submitCard?.icons?.[0]?.fields?.icon?.fields;

	return (
		<div className="container-xxl">
			<div className="px-md-3 px-1 pb-3 bottom-styles">
				{submitCard && showSuccessCard && submitSuccess && (
					<SuccessMessageCard
						ref={successCardRef}
						title={submitCard.title}
						subTitle={submitCard.subTitle}
						iconUrl={successIcon?.file.url}
						iconTitle={successIcon?.title ?? null}
						onClose={handleCloseSuccessCard}
					/>
				)}

				<div className="form-container survey-form">
					<form
						onSubmit={(e) => {
							e.preventDefault();
							handleSubmit();
						}}
						noValidate
					>
						<div className=" text-body ">
							{steps.map((step, index) => {
								const theme = step?.theme?.[0]?.fields?.dynamicStyles?.questionTheme;
								const stepKey = `${step?.slug ?? step?.title ?? "step"}-${index}`;

								if (theme === "form-fields-group") {
									return (
										<ADAInputLayout
											key={stepKey}
											currentStep={step}
											formData={formData}
											handleChange={handleChange}
											errors={errors}
											setErrors={setErrors}
											resetKey={resetCounter}
										/>
									);
								}

								if (theme === "radio-and-select-dropdowns-group") {
									return (
										<ConditionalRadioLayout
											key={stepKey}
											data={data}
											currentStep={step}
											formData={formData}
											handleChange={handleChange}
											openDropdowns={openDropdowns}
											toggleDropdown={toggleDropdown}
											closeDropdown={closeDropdown}
										/>
									);
								}

								if (theme === "conditional-radio-group") {
									return (
										<RadioAndDropdownLayout
											key={stepKey}
											currentStep={step}
											formData={formData}
											handleChange={handleChange}
										/>
									);
								}

								return null;
							})}
							{errors.api && (
								<div className="alert alert-danger mb-3" role="alert">
									{errors.api}
								</div>
							)}

							<div className="pb-3 d-flex gap-3 survey-actions flex-wrap">
								{submitButton && (
									<button
										type="submit"
										className=" px-4 fw-semibold rounded-5 py-2 submit-btn"
										onClick={handleSubmit}
										disabled={!isFormValid || isSubmitting}
										aria-disabled={!isFormValid || isSubmitting}
									>
										{isSubmitting ? UITexts.submitting : submitButton?.fields?.title}
									</button>
								)}
								{resetButton && (
									<button
										type="button"
										disabled={!isDirty}
										className="app-btn app-btn--outline rounded-5 fw-semibold reset-btn py-2 px-4"
										onClick={handleReset}
									>
										{resetButton.fields.title}
									</button>
								)}
							</div>
						</div>
					</form>
				</div>
			</div>
		</div>
	);
}
