import { Document } from "@contentful/rich-text-types";

export interface FileRef {
	fields: { url: string };
}

export interface IconRef {
	fields: { file: FileRef["fields"] };
}

export interface IconEntry {
	fields: { icon: IconRef };
}

export interface LinkEntry {
	fields: { url: string; isInternal: boolean };
}

export interface ContentfulSys {
	id: string;
}

export interface CardFields {
	title: string;
	subTitle: Document;
	icons?: IconEntry[];
}

export interface CardEntry {
	sys: ContentfulSys;
	fields: CardFields;
}

export interface FormFields {
	label: string;
	options?: string[];
	placeholder?: string;
}

export interface ActionFields {
	title: string;
	link?: LinkEntry[];
}

export interface SectionFields {
	actions?: { fields: ActionFields }[];
	forms?: { fields: FormFields }[];
}

export interface BackgroundImageCardProps {
	data: {
		title?: string;
		description?: Document;
		primaryImage?: {
			fields: { file: { url: string }; title?: string; description?: string };
		}[];
		secondaryImage?: {
			fields: { file: { url: string }; title?: string; description?: string };
		}[];
		subImages?: {
			fields: { file: { url: string }; title?: string; description?: string };
		}[];
		cards?: CardEntry[];
		sections?: { fields: SectionFields }[];
		actions?: { fields: ActionFields }[];
	};
}

export type RichTextNode = {
	nodeType?: string;
	value?: string;
	content?: RichTextNode[];
};
