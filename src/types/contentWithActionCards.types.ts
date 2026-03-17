import { Document } from "@contentful/rich-text-types";

export interface ContentfulAsset {
	fields: {
		file: {
			url: string;
		};
	};
}

export interface ContentfulIcon {
	fields: {
		icon: ContentfulAsset;
	};
}

export interface ContentfulLink {
	fields: {
		url: string;
		isInternal?: boolean;
	};
}

export interface ContentfulAction {
	fields: {
		slug: string;
		title: string;
		label?: string;
		icon?: ContentfulAsset;
		link?: ContentfulLink[];
		url?: string;
	};
}

export interface ContentfulCard {
	sys: {
		id: string;
	};
	fields: {
		title: string;
		subTitle?: Document | string;
		content?: Document | string;
		actions?: ContentfulAction[];
	};
}

export interface ContentWithActionCardsData {
	title?: string;
	subTitle?: Document | string;
	description?: Document | string;
	bulletPoints?: Array<Document | string>;
	primaryContent?: Document;
	cards?: ContentfulCard[];
	icons?: ContentfulIcon[];
	secondaryContent?: Document;
	//layoutVariant?: "broker" | "fwa" | "content-only";
}

export interface ContentWithActionCardsProps {
	data: ContentWithActionCardsData;
}

export interface EmbeddedEntryNode {
	data: {
		target?: {
			fields?: {
				icon?: {
					fields?: {
						file?: {
							url?: string;
						};
					};
				};
			};
		};
	};
}

export interface CardBoxProps {
	cards: ContentfulCard[];
	router: ReturnType<typeof import("next/navigation").useRouter>;
}
