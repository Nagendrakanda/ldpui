import type { Document } from "@contentful/rich-text-types";
import type { FormSectionFields } from "./dynamicForm.types";

export interface DropdownFormFields {
	options: string[];
	slug?: string;
	label?: string;
	placeholder?: string;
}

export interface DropdownForm {
	fields?: DropdownFormFields;
}

export interface SectionFields {
	layout?: string;
	slug?: string;
	dropdownForms?: DropdownForm[];
	formSection?: FormSectionFields;
}

export interface ActionLink {
	title?: string;
	url?: string;

	isInternal?: boolean;
	icons?: unknown;
	files?: {
		fields: {
			file: {
				url: string;
				fileName: string;
			};
		};
	};
}

export interface IconFile {
	url: string;
	title?: string;
}

export interface IconFields {
	slug?: string;
	icon?: {
		fields?: {
			file?: IconFile;
			title?: string;
		};
	};
	text?: string;
}

export interface Icon {
	fields: IconFields;
}
export interface SectionData {
	fields?: FormSectionFields & {
		slug?: string;
		sections?: SectionData[];
		primaryContent?: Document;
	};
}

export interface SecondaryContent {
	fields?: {
		title?: string;
		subTitle?: Document;
		icons?: Icon[];
	};
	sys?: {
		id?: string;
	};
}

export interface CardFields {
	title?: string;
	subTitle?: Document;
	content?: Document;
	secondaryContent?: SecondaryContent[];
	slug?: string;
	actions?: CardData[];
}

export interface CardData {
	fields?: CardFields;
	sys?: {
		id?: string;
	};
}

export interface ResolvedCardData extends CardData {
	fields: CardFields;
}

export interface DropDownFormData {
	slug: string;
	cards?: CardData[];
	sections?: SectionData[];
	forms?: DropdownForm[];
	icons?: Icon[];
	includes?: {
		Entry?: CardData[];
	};
	subTitle?: Document;
	secondaryContent?: Document;
}

export interface DropDownFormProps {
	data: DropDownFormData;
}
