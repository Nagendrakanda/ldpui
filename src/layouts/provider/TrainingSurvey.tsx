"use client";

import { useState, useEffect, useMemo, useRef } from "react";
import { documentToReactComponents } from "@contentful/rich-text-react-renderer";
import "@/styles/TrainingSurvey.css";
import { TIMEOUTS, UITexts } from "@/utils/constants";
import { FormEntry, FormField, TrainingSurveyData, TrainingSurveyProps } from "@/types/trainingSurvey.types";
import { generateFieldKey, getDeviceType, getSourceChannel } from "@/utils/commonHelper";
import "@/styles/FaqLayout.css";
import { callSubmitAPI, logApiError } from "@/services/formSubmit.service";
import SuccessMessageCard from "@/components/common/SuccessMessageCard";

export function getRequiredApiUrl(data: Readonly<TrainingSurveyData>): string {
	const firstActionFields = data?.actions?.[0]?.fields as { link?: { fields?: { url?: string } }[] } | undefined;

	const url = firstActionFields?.link?.[0]?.fields?.url;
	return url || "";
}

export default function TrainingSurvey({ data }: Readonly<TrainingSurveyProps>) {
	const [formData, setFormData] = useState<Record<string, string>>({});
	const [errors, setErrors] = useState<Record<string, string>>({});
	const [isSubmitting, setIsSubmitting] = useState(false);
	const [submitSuccess, setSubmitSuccess] = useState(false);
	const successCardRef = useRef<HTMLDivElement | null>(null);
	const [isDirty, setIsDirty] = useState(false);
	const initialFormData = useMemo(() => {
		const initial: Record<string, string> = {};

		data?.forms?.forEach((form: FormEntry) => {
			const field = form.fields;
			const fieldKey = generateFieldKey(field.label);
			initial[fieldKey] = "";
		});

		return initial;
	}, [data]);

	useEffect(() => {
		setFormData(initialFormData);
	}, [initialFormData]);

	const handleChange = (fieldKey: string, value: string) => {
		setFormData((prev) => ({
			...prev,
			[fieldKey]: value,
		}));
		setIsDirty(true);
		if (errors[fieldKey]) {
			setErrors((prev) => ({
				...prev,
				[fieldKey]: "",
			}));
		}
	};

	const isFormValid = () => {
		if (!data?.forms) return false;

		const requiredFieldsFilled = data.forms
			.filter((form: FormEntry) => form.fields.required)
			.every((form: FormEntry) => {
				const field = form.fields;
				const fieldKey = generateFieldKey(field.label);
				return formData[fieldKey]?.trim() !== "";
			});

		return requiredFieldsFilled;
	};

	useEffect(() => {
		if (submitSuccess && successCardRef.current && typeof successCardRef.current.scrollIntoView === "function") {
			successCardRef.current.scrollIntoView({
				behavior: "smooth",
				block: "start",
			});
		}
	}, [submitSuccess]);

	const handleSubmit = async () => {
		try {
			setErrors({});
			submitFinal();
		} catch (error) {
			void logApiError(error, "TrainingSurvey - handleSubmit", { formData });
		}
	};

	const slug = data?.slug;
	const apiUrl = getRequiredApiUrl(data);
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
			await callSubmitAPI(payload);

			// Success - reset form
			setFormData(initialFormData);
			setSubmitSuccess(true);
			setIsSubmitting(false);

			// Clear success message after 5 seconds
			setTimeout(() => setSubmitSuccess(false), TIMEOUTS.formSubmitSuccessCardTImeoutMs);
		} catch (error) {
			void logApiError(error, "TrainingSurvey - submitFinal", {
				slug,
				payload,
			});
			setIsSubmitting(false);
		}
	}

	const getFieldKey = (field: FormField): string => {
		return generateFieldKey(field.label);
	};

	const renderRadioField = (field: FormField, fieldKey: string) => {
		return (
			<div className="bottom-spacing training-survey" key={fieldKey}>
				<label className="form-label d-block text-body expand-style">{field.label}</label>
				<div className="d-flex flex-column gap-3 text-styles">
					{field.options?.map((option: string) => (
						<div className="form-check" key={option}>
							<input
								className="form-check-input"
								type="radio"
								name={fieldKey}
								id={`${fieldKey}-${option}`}
								value={option}
								checked={formData[fieldKey] === option}
								onChange={(e) => handleChange(fieldKey, e.target.value)}
							/>
							<label className="form-check-label text-body  ms-2" htmlFor={`${fieldKey}-${option}`}>
								{option}
							</label>
						</div>
					))}
				</div>
				{errors[fieldKey] && <div className="text-danger small mt-2">{errors[fieldKey]}</div>}
			</div>
		);
	};

	const renderTextareaField = (field: FormField, fieldKey: string) => {
		return (
			<div className="mb-4 col-12 ">
				<label className="form-label d-block mb-3 field-label" htmlFor={fieldKey}>
					{field.label}
				</label>
				<textarea
					id={fieldKey}
					className={`form-control ${errors[fieldKey] ? "is-invalid" : ""}`}
					rows={5}
					value={formData[fieldKey] || ""}
					onChange={(e) => handleChange(fieldKey, e.target.value)}
				/>
				{errors[fieldKey] && <div className="invalid-feedback">{errors[fieldKey]}</div>}
			</div>
		);
	};

	const renderButton = () => {
		const submitButton = data?.actions?.[0];
		const resetButton = data?.actions?.[1];

		const handleReset = () => {
			setFormData(initialFormData);
			setIsDirty(false);
			setErrors({});
		};

		return (
			<div className="mt-3 d-flex flex-wrap gap-4">
				{submitButton && (
					<button
						type="button"
						onClick={handleSubmit}
						disabled={!isFormValid() || isSubmitting}
						className="btn px-4 px-md-4 rounded-5 submit-btn app-btn"
					>
						{isSubmitting ? UITexts.submitting : submitButton.fields.title}
					</button>
				)}

				{resetButton && (
					<button
						type="button"
						onClick={handleReset}
						disabled={!isDirty}
						className="btn app-btn app-btn--outline reset-btn px-3 px-md-4 rounded-5 min-text"
					>
						{resetButton.fields.title}
					</button>
				)}
			</div>
		);
	};
	const submitCard = data.cards?.[0]?.fields;
	const successIcon = submitCard?.icons?.[0]?.fields?.icon?.fields;

	return (
		<main className="container-xxl  py-md-3">
			<div className="px-md-3 px-1 bottom-styles">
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
				<div className="form-container survey-form">
					{data?.title && <h1 className="mb-3 compliance-title">{data.title}</h1>}

					{data?.subTitle && <div className="mb-4">{documentToReactComponents(data.subTitle)}</div>}

					<form onSubmit={(e) => e.preventDefault()}>
						<div>
							{data.forms
								?.sort((a: FormEntry, b: FormEntry) => a.fields.order - b.fields.order)
								.map((form: FormEntry) => {
									const field = form.fields;
									const fieldKey = getFieldKey(field);

									if (field.fieldType === UITexts.radio) {
										return <div key={fieldKey}>{renderRadioField(field, fieldKey)}</div>;
									}

									if (field.fieldType === UITexts.textarea) {
										return <div key={fieldKey}>{renderTextareaField(field, fieldKey)}</div>;
									}

									return null;
								})}

							<div className="mt-4">{renderButton()}</div>
						</div>
					</form>
				</div>
			</div>
		</main>
	);
}
