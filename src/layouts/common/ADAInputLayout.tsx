import { documentToReactComponents } from "@contentful/rich-text-react-renderer";
import InputField from "@/components/InputField";
import { ADAInputLayoutProps } from "@/types/survey.types";
import "@/styles/Survey.css";
import { UITexts } from "@/utils/constants";

export default function ADAInputLayout({
	currentStep,
	formData,
	handleChange,
	setErrors,
	renderButton = null,
	resetKey = 0,
}: Readonly<ADAInputLayoutProps>) {
	const normalizeText = (value: string | undefined): string => (value ?? "").trim().toLowerCase();

	const normalizeInputValue = (value: unknown): string => {
		if (Array.isArray(value)) return value.join(", ");
		if (typeof value === "string") return value;
		return "";
	};

	const normalizeFieldValue = (value: unknown): string | string[] => {
		if (Array.isArray(value)) return value;
		if (typeof value === "string") return value;
		return "";
	};

	const normalizeDependentValue = (value: unknown): string | string[] | undefined => {
		if (Array.isArray(value)) return value;
		if (typeof value === "string") return value;
		return undefined;
	};

	return (
		<div className="mb-3 bottom-spacing">
			<div className="mb-2">
				{currentStep?.subTitle && (
					<div className="mb-3 text-body">{documentToReactComponents(currentStep.subTitle)}</div>
				)}
				<h2 className="customh2 text-primary mb-3 mb-md-4">{currentStep.title}</h2>
				<div className="mb-4 text-body ">
					{currentStep?.description && documentToReactComponents(currentStep.description)}
				</div>
			</div>
			<div className="row ">
				{currentStep?.forms?.map((form, index) => {
					const fieldKey = form.fields.slug;
					const width = form.fields.width;
					const fieldLabel = normalizeText(form.fields.label);
					const fieldSlug = normalizeText(form.fields.slug);
					const fieldType = normalizeText(form.fields.fieldType);
					const formOptions = form.fields.options ?? [];
					let widthClass = "col-12";
					if (width === UITexts.halfWidth) {
						widthClass = "col-lg-6";
					} else if (width === UITexts.oneThirdWidth) {
						widthClass = "col-md-4";
					}
					if (form.fields.fieldType === UITexts.Date && form.fields.helperText === UITexts.todaysDate) {
						return (
							<div className={`${widthClass}`} key={`${fieldKey}-${index}-${resetKey}`}>
								<label className="field-title">{form.fields.label}</label>
								<input
									type="text"
									className="form-control input-field-style"
									value={normalizeInputValue(formData[fieldKey])}
									readOnly
									aria-readonly="true"
								/>
							</div>
						);
					}

					const healthPlanField = currentStep?.forms?.find(
						(f) => {
							const healthLabel = normalizeText(f.fields.label);
							const healthSlug = normalizeText(f.fields.slug);
							return (
								healthLabel === normalizeText(UITexts.selectHealthPlan) ||
								healthLabel.includes("health plan") ||
								healthSlug.includes("health-plan") ||
								healthSlug.includes("healthplan")
							);
						},
					);
					const parentFieldSlug = healthPlanField?.fields.slug;
					const isHealthPlanField = fieldKey === parentFieldSlug;
					const hasHealthPlanFormattedOptions = formOptions.some((option) => {
						const separatorIndex = option.lastIndexOf("-");
						return separatorIndex > 0 && option.slice(separatorIndex + 1).trim().length > 0;
					});
					const isProductLineField =
						fieldType === "select" &&
						!isHealthPlanField &&
						Boolean(parentFieldSlug) &&
						(fieldSlug.includes("product-line") ||
							fieldSlug.includes("productline") ||
							fieldLabel === normalizeText(UITexts.selectProductLine) ||
							fieldLabel.includes("product line") ||
							hasHealthPlanFormattedOptions);
						return (
						<div className={`${widthClass}`} key={`${fieldKey}-${index}-${resetKey}`}>
							<InputField
								field={form.fields}
								value={normalizeFieldValue(formData[fieldKey])}
								onChange={(value: string, error: string) => {
									handleChange(fieldKey, value);
									setErrors((prev) => ({
										...prev,
										[fieldKey]: error,
									}));
								}}
								dependentOnValue={
									isProductLineField && parentFieldSlug
										? normalizeDependentValue(formData[parentFieldSlug])
										: undefined
								}
								filterFn={
									isProductLineField
										? (option, parentValue) => {
												const normalizedOption = option.trim();
												const selectedOrg = parentValue?.trim().toLowerCase();
												const separatorIndex = normalizedOption.lastIndexOf("-");
												if (separatorIndex < 0 || !selectedOrg) return false;
												const orgInOption = normalizedOption
													.slice(separatorIndex + 1)
													.trim()
													.toLowerCase();
												return orgInOption === selectedOrg;
											}
										: undefined
								}
								disabled={isProductLineField && !!parentFieldSlug && !formData[parentFieldSlug]}
							/>
						</div>
					);
				})}
			</div>
			<div className="mb-4 text-body ">
				{currentStep?.secondaryContent && documentToReactComponents(currentStep.secondaryContent)}
			</div>
			{renderButton}
		</div>
	);
}
