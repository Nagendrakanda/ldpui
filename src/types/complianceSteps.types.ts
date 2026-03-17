import { Document as ContentfulDocument } from "@contentful/rich-text-types";

export interface File {
	url: string;
}

export interface IconFile {
	fields: {
		file: File;
	};
}

export interface Icon {
	fields: {
		icon?: IconFile;
		file?: File;
	};
}

export interface AssetFile {
	url: string;
	fileName?: string;
}

export interface Asset {
	fields: {
		file: AssetFile;
	};
}

export interface AssetFile {
	url: string;
	fileName?: string;
}

export interface Asset {
	fields: {
		file: AssetFile;
	};
}

export interface ActionFields {
	title: string;
	url?: string;
	slug?: string;
	files?: Asset;
	isInternal?: boolean;
	icons?: Icon[];
	icon?: Icon;
}

export interface Action {
	fields: ActionFields;
	isInternal?: boolean;
	files?: Asset;
}

export interface CardContentFields {
	title: string;
	actions?: Action[];
	subTitle?: ContentfulDocument;
	icons?: Icon[];
	content?: ContentfulDocument;
}

export interface CardContent {
	fields: CardContentFields;
}

export interface AccordionFields {
	title: string;
	slug: string;
	cardContent?: CardContent[];
	actions?: Action[];
}

export interface Accordion {
	fields: AccordionFields;
}

export interface StepFields {
	sys?: {
		id: string;
	};
	slug?: string;
	title: string;
	subTitle?: ContentfulDocument;
	description?: ContentfulDocument;
	accordians?: Accordion[];
	cards?: CardContent[];
	sections?: Step[];
	icons?: Icon[];
}

export interface Step {
	fields: StepFields;
}

export interface ComplianceStepProps {
	data: {
		sections: Step[];
	};
}
