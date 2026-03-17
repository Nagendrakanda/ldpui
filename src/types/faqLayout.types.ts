import type { Document } from "@contentful/rich-text-types";

export interface ContentfulFile {
	url?: string;
}

export interface ContentfulIcon {
	fields?: {
		icon?: {
			fields?: {
				file?: ContentfulFile;
				title?: string;
			};
		};
		file?: ContentfulFile;
		title?: string;
	};
}

export interface ContentfulEntryFields {
	slug?: string;
	title: string;
	description: Document;
	icon?: ContentfulIcon;
	icons?: ContentfulIcon[];
	cardContent?: CardContentEntry[];
	actions?: FaqActionEntry[];
}

export interface CardContentFields {
	title: string;
	subTitle: Document;
	// icons?: ContentfulIcon[];
	icons?: ContentfulIcon[];
}

export interface CardContentEntry {
	fields: CardContentFields;
}

export interface FaqActionLinkFields {
	url?: string;
	isInternal?: boolean;
}

export interface FaqActionLinkEntry {
	fields?: FaqActionLinkFields;
}

export interface FaqActionFields {
	title?: string;
	url?: string;
	slug?: string;
	isInternal?: boolean;
	link?: FaqActionLinkEntry[];
}

export interface FaqActionEntry {
	fields?: FaqActionFields;
}
export interface ContentfulEntry {
	fields: ContentfulEntryFields;
}

export interface SectionData {
	title: string;
	accordians?: ContentfulEntry[];
	icons?: ContentfulEntry[];
	primaryContent?: Document;
}

export interface FaqItem {
	id: string;
	question: string;
	answer: Document;
	cardContent?: CardContentEntry[];
	actions?: FaqActionEntry[];
}
