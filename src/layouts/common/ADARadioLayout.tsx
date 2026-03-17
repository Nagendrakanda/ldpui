import { documentToReactComponents } from "@contentful/rich-text-react-renderer";
import type { SubSection, Form, FormField, ADARadioLayoutProps } from "@/types/survey.types";
import { UITexts } from "@/utils/constants";

export default function ADARadioLayout({
	currentStep,
	formData,
	handleChange,
	renderButton,
}: Readonly<ADARadioLayoutProps>) {
	const normalizeInputValue = (value: unknown): string => {
		if (Array.isArray(value)) return value.join(", ");
		if (typeof value === "string") return value;
		return "";
	};

	const handleCheckboxChange = (fieldKey: string, option: string): void => {
		const currentValue = (formData[fieldKey] as string[]) || [];

		const newValue = currentValue.includes(option)
			? currentValue.filter((opt) => opt !== option)
			: [...currentValue, option];

		handleChange(fieldKey, newValue);
	};

	const isCheckboxChecked = (fieldKey: string, option: string): boolean => {
		const currentValue = formData[fieldKey] as string[] | undefined;
		return currentValue?.includes(option) ?? false;
	};

	const renderRadioField = (field: FormField, fieldSlug: string) => {
		return (
			<div className="mb-4">
				<label className="form-label d-block mb-3">
					{field.label}
					{field.required && <span className="text-danger"> *</span>}
				</label>
				{field.helperText && <small className="text-muted d-block mb-3">{field.helperText}</small>}
				<div className="d-flex gap-4">
					{field.options?.map((option: string, optIdx: number) => (
						<div className="form-check" key={`${option}-${optIdx}`}>
							<input
								className="form-check-input"
								type="radio"
								name={fieldSlug}
								id={`${fieldSlug}-${optIdx}`}
								value={option}
								checked={formData[fieldSlug] === option}
								onChange={(e) => handleChange(fieldSlug, e.target.value)}
							/>
							<label className="form-check-label" htmlFor={`${fieldSlug}-${optIdx}`}>
								{option}
							</label>
						</div>
					))}
				</div>
			</div>
		);
	};

	const renderMultiSelectField = (field: FormField, fieldSlug: string) => {
		return (
			<div className="mb-2">
				<label className="form-label d-block mb-3">
					{field.label}
					{field.required && <span className="text-danger"> *</span>}
				</label>
				{field.helperText && <small className="text-muted d-block mb-3">{field.helperText}</small>}
				<div className="row col-12 col-md-6">
					{field.options?.map((option: string, optIdx: number) => (
						<div className="col-12 col-md-6 mb-2" key={`${option}-${optIdx}`}>
							<div className="form-check">
								<input
									className="form-check-input"
									type="checkbox"
									id={`${fieldSlug}-${optIdx}`}
									checked={isCheckboxChecked(fieldSlug, option)}
									onChange={() => handleCheckboxChange(fieldSlug, option)}
								/>
								<label className="form-check-label" htmlFor={`${fieldSlug}-${optIdx}`}>
									{option}
								</label>
							</div>
						</div>
					))}
				</div>
			</div>
		);
	};

	const renderTextField = (field: FormField, fieldSlug: string) => {
		const isTextarea = field.fieldType === UITexts.textarea;

		return (
			<div className="mb-4">
				<label htmlFor={fieldSlug} className="form-label d-block mb-3">
					{field.label}
				</label>
				{field.helperText && <small className="text-muted d-block mb-3">{field.helperText}</small>}
				{isTextarea ? (
					<textarea
						id={fieldSlug}
						className="form-control"
						placeholder={field.placeholder}
						value={normalizeInputValue(formData[fieldSlug])}
						onChange={(e) => handleChange(fieldSlug, e.target.value)}
						required={field.required}
						rows={4}
					/>
				) : (
					<input
						id={fieldSlug}
						type={field.fieldType.toLowerCase()}
						className="form-control"
						placeholder={field.placeholder}
						value={normalizeInputValue(formData[fieldSlug])}
						onChange={(e) => handleChange(fieldSlug, e.target.value)}
						required={field.required}
					/>
				)}
			</div>
		);
	};

	return (
		<div className="pt-4">
			<div className="mb-3">
				<p className="customh3 mb-3 text-primary fw-semibold ada-title">{currentStep?.title}</p>
				{currentStep?.description && (
					<div className="mb-3">
						<i className="text-muted">{documentToReactComponents(currentStep.description)}</i>
					</div>
				)}
			</div>

			{(currentStep?.sections || []).map((section: SubSection, sectionIdx: number) => {
				const sectionFields = section.fields;

				return (
					<div key={`${sectionFields.title}-${sectionIdx}`} className="mb-3 pb-2 border-bottom">
						{sectionFields.title && (
							<div className="mb-4">
								<p className="customh5 text-primary ada-section-title fw-semibold">{sectionFields.title}</p>
								{sectionFields.subTitle && (
									<div className="mt-2 fs-5 fw-normal">
										{documentToReactComponents(sectionFields.subTitle)}
									</div>
								)}
							</div>
						)}

						<div>
							{(sectionFields.forms || [])
								.sort((a: Form, b: Form) => (a.fields.order || 0) - (b.fields.order || 0))
								.map((form: Form, formIdx: number) => {
									const field: FormField = form.fields;
									const fieldSlug: string = field.slug;

									return (
										<div key={`${fieldSlug}-${formIdx}`}>
											{(field.fieldType === UITexts.text ||
												field.fieldType === UITexts.email ||
												field.fieldType === UITexts.number ||
												field.fieldType === UITexts.tel ||
												field.fieldType === UITexts.textarea) &&
												renderTextField(field, fieldSlug)}
											{field.fieldType === UITexts.radio && renderRadioField(field, fieldSlug)}
											{field.fieldType === UITexts.multiSelect &&
												field.options &&
												renderMultiSelectField(field, fieldSlug)}
											{field.fieldType === UITexts.select &&
												field.options &&
												renderRadioField(field, fieldSlug)}
										</div>
									);
								})}
						</div>
					</div>
				);
			})}

			{renderButton}
		</div>
	);
}
