import { Document } from "@contentful/rich-text-types";
import { FieldsType } from "contentful";

export interface ContentfulFile {
	url: string;
	fileName?: string;
	contentType?: string;
	details?: {
		size?: number;
		image?: { width: number; height: number };
	};
}

export interface ContentfulAsset {
	fields: {
		title?: string;
		alt?: string;
		file: ContentfulFile;
	};
}

export interface ContentfulAction {
	sys: { id: string };
	fields: {
		title: string;
		type?: string;
		link?: ContentfulActionLink[];
	};
}

// input field validations
export interface InputValidations {
	minLength?: number;
	maxLength?: number;
	pattern?: string;
	errorMessage?: string;
	invalidMessage?: string;
	noFutureDate?: boolean;
}

export interface ContentfulFormField {
	sys: { id: string };
	fields: {
		slug?: string;
		label?: string;
		safeLabel?: string;
		fieldType: string;
		placeholder?: string;
		options?: string[];
		required?: boolean;
		width?: string;
		order?: number;
		helperText?: string;
		inputValidations?: InputValidations;
	};
}

export interface InputFieldState {
	label?: string;
	fieldType?: string;
	normalizedType?: string;
	placeholder?: string;
	required?: boolean;
	options?: string[];
	safeLabel?: string;
	fieldId?: string;
	error: string;
	setError: React.Dispatch<React.SetStateAction<string>>;
	setErrorValue: React.Dispatch<React.SetStateAction<string>>;
	touched: boolean;
	setTouched: React.Dispatch<React.SetStateAction<boolean>>;
	openDropdown: boolean;
	setOpenDropdown: React.Dispatch<React.SetStateAction<boolean>>;
	dropdownRef: React.RefObject<HTMLDivElement | null>;
	dateRef: React.RefObject<HTMLInputElement | null>;
	inputValidations?: InputValidations;
	minLength?: number;
	maxLength?: number;
	pattern?: string;
	errorMessage?: string;
	invalidMessage?: string;
	validate: (val: string) => string;
	handleBlur: (e?: React.FocusEvent) => void;
	handleValueChange: (val: string) => void;
	commonInputProps: React.InputHTMLAttributes<HTMLInputElement>;
	commonTextareaProps: React.TextareaHTMLAttributes<HTMLTextAreaElement>;
	filteredOptions?: string[];
	displayValue: string;
	onChange?: (value: string, error: string) => void;
	value: string;
	disabled: boolean;
	field?: ContentfulFormField["fields"];
	isZipField?: boolean;
	showDependentOptionLabel?: boolean;
}
// for  link section in cards
export interface ContentfulLinkItem {
	sys: { id: string };
	fields: {
		title?: string;
		url?: string;
		files?: ContentfulAsset;
		icons?: { fields: { icon: ContentfulAsset } }[];
	};
}

export interface ContentfulLinkSection {
	sys: { id: string };
	fields: {
		links: ContentfulLinkItem[];
	};
}

export interface ContentfulCard {
	sys: { id: string };
	fields: {
		title: string;
		description?: string;
		icon?: ContentfulAsset;
		content?: Document;
		actions?: ContentfulAction[];
		linkSection?: ContentfulLinkSection[];
		icons: { fields: { icon: ContentfulAsset } }[];
	};
}

export interface FormSectionFields {
	title?: string;
	subTitle?: Document;
	description?: Document;
	secondaryContent?: Document;
	forms?: ContentfulFormField[];
	actions?: ContentfulAction[];
	cards?: ContentfulCard[];
}

export interface FormSection {
	fields: FormSectionFields;
}

export interface FormComponentData {
	cards?: FieldsType[];
	slug?: string;
	sections: FormSection[];
}

// for dynamic styles
export interface DynamicFormTheme {
	sys: { id: string };
	fields: {
		dynamicStyles?: {
			position?: string;
			cardBorder?: string;
			cardBackground?: string;
			border?: string;
			background?: string;
			cardShadow?: string;
			column?: string;
		};
	};
}

// dynamic form data
export interface DynamicFormData {
	slug?: string;
	title: string;
	subTitle?: Document;
	description?: Document;
	primaryContent?: Document;
	secondaryContent?: Document;
	sections?: FormSection[];
	cards?: ContentfulCard[];
	theme?: DynamicFormTheme[];
}

//input field props

export interface FieldErrorState {
	error: string;
	touched: boolean;
}
export interface BasicInputProps extends FieldErrorState {
	label?: string;
	commonProps: React.InputHTMLAttributes<HTMLInputElement>;
}
export interface TextareaInputProps extends FieldErrorState {
	label?: string;
	commonProps: React.TextareaHTMLAttributes<HTMLTextAreaElement>;
}
export interface DateInputProps extends BasicInputProps {
	dateRef: React.RefObject<HTMLInputElement | null>;
}
export interface SelectFieldProps extends FieldErrorState {
	label?: string;
	safeLabel?: string;
	placeholder?: string;
	disabled?: boolean;
	openDropdown: boolean;
	setOpenDropdown: React.Dispatch<React.SetStateAction<boolean>>;
	displayValue: string;
	filteredOptions?: string[];
	dropdownRef: React.RefObject<HTMLDivElement | null>;
	onSelect: (value: string) => void;
	onBlurValidation?: (e?: React.FocusEvent) => void;
	value: string;
	options?: string[];
	className?: string;
	showDependentOptionLabel?: boolean;
}
export interface PhoneInputFieldProps extends FieldErrorState {
	label?: string;
	value: string;
	commonProps: React.InputHTMLAttributes<HTMLInputElement>;
	handlePhoneChange: (value: string) => void;
	validate: (value: string) => string;
	setTouched: React.Dispatch<React.SetStateAction<boolean>>;
	setError: React.Dispatch<React.SetStateAction<string>>;
	onChange?: (value: string, error: string) => void;
}

export interface DefaultInputFieldProps extends FieldErrorState {
	label?: string;
	commonProps: React.InputHTMLAttributes<HTMLInputElement>;
	inputType: "text" | "number";
	field?: ContentfulFormField["fields"];
	safeLabel?: string;
}

export interface InputFieldProps {
	field: {
		label?: string;
		fieldType: string;
		placeholder?: string;
		options?: string[];
		required?: boolean;
		width?: string;
		order?: number;
		helperText?: string;
		inputValidations?: InputValidations;
	};
	value?: string | string[];
	onChange?: (value: string, error: string) => void;
	dependentOnValue?: string | string[];
	filterFn?: (option: string, parentValue: string) => boolean;
	disabled?: boolean;
	radioQuestionNumber?: number;
}

export interface FormComponentProps {
	data: FormComponentData;
	preview?: boolean;
	onRequestReview?: () => void;
	onCancelReview?: () => void;
	onFinalSubmit?: () => void;
}

export interface FormField {
	label: string;
	fieldType: string;
	placeholder?: string;
	options?: string[];
	required?: boolean;
	width?: string;
	helperText?: string;
	order?: number;
}
export interface ActionButton {
	title: string;
}

export interface ContactFormProps {
	form: FormField[]; // Contentful fields array
	formButton: ActionButton[];
	formType: "member" | "provider" | "broker";
	onReviewClick?: (data: Record<string, string>) => void;
	disableDefaultSubmit?: boolean;
}

export interface ContentfulActionLink {
	sys: { id: string };
	fields: {
		isInternal?: boolean;
		slug?: string;
		url: string;
	};
}
