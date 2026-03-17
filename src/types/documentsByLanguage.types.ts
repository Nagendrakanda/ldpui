import { Document } from "@contentful/rich-text-types";

export interface ContentfulAsset {
	fields: {
		file: {
			url: string;
			contentType?: string;
		};
		title?: string;
	};
}

export interface IconEntry {
	fields: {
		slug: string;
		icon: ContentfulAsset;
		text?: string;
	};
}

export interface LinkFields {
	title: string;
	languageToggle: string;
	icons?: IconEntry[];
	url: string;
	files?: {
		fields: {
			file: {
				fileName: string;
				url: string;
			};
		};
	};
}

export interface Links {
	fields: LinkFields;
}

export interface StateFields {
	title: string;
	links?: Links[];
}

export interface Sys {
	id: string;
}

export interface StateReference {
	sys: Sys;
	fields: StateFields;
}

export interface LinkSectionFields {
	title: string;
	layout: string;
	links: Links[] | StateReference[];
}

export interface LinkSection {
	fields: LinkSectionFields;
}

export interface CardEntry {
  sys: {
    id: string;
  };
  fields: Card;
}

export interface Card{
	title?:string;
	subTitle?:Document;
}

export interface SectionLayout8Data {
	title?: string;
	description?: Document;
	subTitle?: Document;
	bulletPoints?: string[];
	primaryContent?: Document;
	secondaryContent?: Document;
	linkSection?: LinkSection[];
	icons?: IconEntry[];
	cards?:CardEntry[];
}

export interface DocumentsByLanguageProps {
	data: SectionLayout8Data;
}
