import { Document } from "@contentful/rich-text-types";

export interface ContentfulAsset {
	fields: {
		file: {
			url: string;
		};
		title?: string;
	};
}

export interface IconEntry {
	fields: {
		icon: ContentfulAsset;
		title?: string;
	};
}

export interface EmbeddedInlineEntryFields {
	title: string;
	url?: string;
	slug?: string;
	isInternal?: boolean;
	icon?: ContentfulAsset;
	type?: string;
}

export interface ActionLinkFields {
	url?: string;
	isInternal?: boolean;
}

export interface ActionFields {
	title?: string;
	type?: string;
	link?: Array<{
		fields?: ActionLinkFields;
	}>;
}

export interface ContentfulAction {
	fields?: ActionFields;
}

export interface ActionLink {
	fields: {
		title: string;
		url: string;
		icons?: IconEntry[];
	};
}

export interface AccordionItem {
	fields: {
		title: string;
		description: Document;
	};
}

export interface ContactCardAction {
	fields: {
		title: string;
		url: string;
		icons?: IconEntry[];
	};
}

export interface ContactCard {
	fields: {
		title: string;
		content: Document;
		icons?: IconEntry[];
		actions?: ContactCardAction[];
	};
}

export interface SectionCardIcon {
	fields: {
		icon?: ContentfulAsset;
		title?: string;
	};
}

export interface SectionCard {
	fields: {
		title?: string;
		subTitle?: Document;
		content?: Document;
		bulletPoints?: string[];
		icons?: SectionCardIcon[];
	};
}

export interface Section {
	fields: {
		cards?: ContactCard[];
	};
}

export interface ThemeFields {
	dynamicStyles?: {
		paddingTop?: boolean;
	};
}

export interface Theme {
	fields: ThemeFields;
}

export interface ContentLayoutData {
	title?: string;
	description?: Document;
	subTitle?: Document;
	primaryContent?: Document;
	secondaryContent?: Document;
	bulletPoints?: string[];
	icons?: IconEntry[];
	accordians?: AccordionItem[];
	cards?: SectionCard[];
	sections?: Section[];
	theme?: Theme[];
	actions?: ContentfulAction[];
}
