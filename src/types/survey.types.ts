import { Document } from "@contentful/rich-text-types";

export type FormDataValue = string | string[] | boolean;

export type FormDataRecord = Record<string, FormDataValue>;

// Field types
export type FieldType = "Text" | "Email" | "Select" | "Textarea" | "Number" | "Tel" | "Radio" | "Multi select" | "Date";

export interface FormField {
	slug: string;
	label: string;
	fieldType: FieldType;
	placeholder?: string;
	required?: boolean;
	options?: string[];
	validationRules?: string;
	helperText?: string;
	order?: number;
	width?: "Full Width" | "Half Width" | "One Third Width";
}

export interface Form {
	sys: SystemMetadata;
	fields: FormField;
}

// Theme types
export interface ThemeFields {
	dynamicStyles?: {
		questionTheme?: string;
	};
}

export interface Theme {
	sys: SystemMetadata;
	fields: ThemeFields;
}

// System metadata
export interface SystemMetadata {
	id: string;
	type?: string;
	linkType?: string;
	urn?: string;
}

// Section types
export interface SubSectionFields {
	title?: string;
	subTitle?: Document;
	forms?: Form[];
	theme?: Theme[];
}

export interface SubSection {
	sys: SystemMetadata;
	fields: SubSectionFields;
}

export interface SectionFields {
	slug: string;
	title?: string;
	subTitle?: Document;
	description?: Document;
	forms?: Form[];
	sections?: SubSection[];
	theme?: Theme[];
	layout?: string;
	secondaryContent?: Document;
}

export interface Section {
	sys: SystemMetadata;
	fields: SectionFields;
}

// Action button types
export interface ActionFields {
	slug: string;
	title: string;
	url?: string;
	isInternal?: boolean;
}

export interface ContentfulAction {
	sys: SystemMetadata;
	fields: ActionFields;
}

// Icon types
export interface IconFile {
	url: string;
	details?: {
		size: number;
		image?: {
			width: number;
			height: number;
		};
	};
}

export interface IconFields {
	file: IconFile;
	title: string;
}

export interface Icon {
	sys: SystemMetadata;
	fields: IconFields;
}

export interface IconWrapper {
	sys: SystemMetadata;
	fields: {
		icon: Icon;
	};
}

// Card types
export interface CardFields {
	title: string;
	subTitle?: Document;
	icons?: IconWrapper[];
}

export interface Card {
	sys: SystemMetadata;
	fields: CardFields;
}

// Survey data types
export interface SurveyData {
	slug: string;
	sections?: Section[];
	actions?: ContentfulAction[];
	cards?: Card[];
}

// Component prop types
export interface ADAInputLayoutProps {
	currentStep: SectionFields;
	formData: FormDataRecord;
	handleChange: (fieldKey: string, value: FormDataValue) => void;
	errors: Record<string, string>;
	setErrors: React.Dispatch<React.SetStateAction<Record<string, string>>>;
	renderButton?: React.ReactNode;
	resetKey?: number;
}

// Props for ConditionalRadioLayout
export interface ConditionalRadioLayoutProps {
	currentStep: SectionFields;
	formData: FormDataRecord;
	handleChange: (fieldKey: string, value: FormDataValue) => void;
	openDropdowns: Record<string, boolean>;
	toggleDropdown: (fieldSlug: string) => void;
	closeDropdown: (fieldSlug: string) => void;
	renderButton?: React.ReactNode;
	// Optional survey-level data, when provided by parent layouts
	data?: SurveyData;
}

export interface SectionLayout27Props {
	currentStep: SectionFields;
	formData: FormDataRecord;
	handleChange: (fieldKey: string, value: FormDataValue) => void;
	renderButton?: React.ReactNode;
}

export interface ADARadioLayoutProps {
	currentStep: SectionFields;
	formData: FormDataRecord;
	handleChange: (fieldKey: string, value: FormDataValue) => void;
	renderButton?: React.ReactNode;
}

export interface RenderButtonProps {
	activeStep: number;
	stepsLength: number;
	continueButton?: ContentfulAction;
	backButton?: ContentfulAction;
	submitButton?: ContentfulAction;
	handleNext: () => void;
	handleBack: () => void;
	handleSubmit: () => void;
}

export interface SurveyLayoutProps {
	data: SurveyData;
}

export interface StepperProps {
	steps: SectionFields[];
	currentStep: number;
	onStepChange: (step: number) => void;
}

export interface Step {
	title?: string;
	description?: string | Document;
}

export interface StepperComponentProps {
	readonly steps: Step[];
	readonly currentStep: number;
	readonly onStepChange?: (stepIndex: number) => void;
}

export interface InputFieldsProps {
	currentStep: SectionFields;
	formData: FormDataRecord;
	handleChange: (fieldKey: string, value: FormDataValue) => void;
	setErrors: React.Dispatch<React.SetStateAction<Record<string, string>>>;
	renderButton?: React.ReactNode;
}

export interface SurveyLayoutProps {
	data: SurveyData;
}
