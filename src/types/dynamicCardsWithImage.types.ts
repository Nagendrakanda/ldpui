import { Document } from "@contentful/rich-text-types";

export interface DynamicStyles {
	backgroundColor?: string;
	headerColor?: string;
	contentColor?: string;
	textColor?: string;
	imagePosition?: string;
	width?: string;
	height?: string;
	mobileWidth?: string;
	mobileHeight?: string;
	gradient?: string;
	imageDesktopHeight?: string;
	imageContainerPosition?: string;
	showImageInMobile?: boolean;
}

export interface ThemeFields {
	dynamicStyles?: DynamicStyles;
	name?: string;
}

export interface ContentfulTheme {
	fields: ThemeFields;
}

export interface IconFile {
	url?: string;
	contentType?: string;
	fileName?: string;
}

export interface IconFields {
	file?: IconFile;
	title?: string;
	description?: string;
}

export interface ContentfulIcon {
	fields: IconFields;
}

export interface IconWithThemeFields {
	icon?: ContentfulIcon;
	theme?: ContentfulTheme;
}

export interface IconWithTheme {
	fields: IconWithThemeFields;
}

export interface CardFields {
	title?: string;
	description?: string;
	icons?: IconWithTheme[];
}

export interface ContentfulCard {
	fields: CardFields;
}

export interface ImageFields {
	file?: {
		url?: string;
		contentType?: string;
		fileName?: string;
	};
	title?: string;
	description?: string;
}

export interface ContentfulImage {
	fields: ImageFields;
}

export interface LinkFields {
	url?: string;
	title?: string;
	isInternal?: boolean;
}

export interface ContentfulLink {
	fields: LinkFields;
}

export interface ActionFields {
	title?: string;
	type?: string;
	link?: ContentfulLink[];
	theme?: ContentfulTheme[];
}

export interface ContentfulAction {
	fields: ActionFields;
}

export interface DynamicCardsWithImageData {
	title?: string;
	description?: Document;
	primaryImage?: ContentfulImage[];
	actions?: ContentfulAction[];
	bulletPoints?: string[];
	theme?: ContentfulTheme[];
	cards?: ContentfulCard[];
	sections?: Array<{
		fields?: {
			title?: string;
			cards?: ContentfulCard[];
		};
	}>;
}

export interface DynamicCardsWithImageProps {
	data?: DynamicCardsWithImageData;
	className?: string;
}

export type CardsListProps = {
	cards: ContentfulCard[];
	isMobile: boolean;
	image: boolean;
	dynamicStyles?: DynamicStyles;
};

export interface RenderButtonProps {
	button: ContentfulAction["fields"];
	buttonData: ContentfulLink["fields"] | undefined;
	buttonColor?: string;
	buttonBgColor?: string;
	image: boolean;
}

export interface RenderImageLocalProps {
	image: ContentfulImage["fields"] | null;
	imageUrl: string;
	path: string;
}
