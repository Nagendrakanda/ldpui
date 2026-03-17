import { Document } from "@contentful/rich-text-types";
interface ImageFields {
	file?: {
		url?: string;
	};
	title?: string;
	description?: string;
}

interface LinkFields {
	url?: string;
}

interface ActionFields {
	title?: string;
	slug?: string;
	type?: string;
	link?: Array<{
		fields?: LinkFields;
	}>;
}

interface DynamicStyles {
	bannerGradientOverlay?: string;
}

interface ThemeFields {
	dynamicStyles?: DynamicStyles;
}

interface ContentfulImage {
	fields?: ImageFields;
}

interface ContentfulAction {
	fields?: ActionFields;
}

interface ContentfulTheme {
	fields?: ThemeFields;
}

export interface BannerData {
	title?: string;
	subTitle?: Document;
	primaryImage?: ContentfulImage[];
	secondaryImage?: ContentfulImage[];
	actions?: ContentfulAction[];
	description?: Document;
	theme?: ContentfulTheme[];
}

export interface BannerProps {
	bannerImage: {
		fields: {
			description?: string;
			title?: string;
			file: {
				url: string;
			};
		};
	};
	bannerLogo?: {
		fields?: {
			description?: string;
			title?: string;
			file?: {
				url?: string;
			};
		};
	} | null;
	bannerTitle?: string;
	bannerOverlayColor?: string;
	heading?: string;
	subHeading?: string;
}
