import { Document } from "@contentful/rich-text-types";
import { FormComponentData } from "./dynamicForm.types";
import { FooterData } from "./footerInterface";
import { ReactNode } from "react";
import { LAYOUT_NAMES } from "@/utils/constants";

export interface DynamicPageProps {
	params: Promise<{ slug: string | string[] }>;
}

export interface SectionData {
	fields?: {
		layout?: string;
	};
}

export interface PageData {
	fields?: {
		sections?: SectionData[];
		cards?: SectionData[];
	};
}

export interface ImageAsset {
	sys: { id: string };
	fields: {
		file: { url: string };
	};
}

export interface CardCategory {
	sys: {
		id: string;
	};
	fields: {
		subTitle: Document;
		title: string;
		description: string;
		icons?: Array<{
			fields: {
				icon: ContentfulImage;
			};
		}>;
		subcontentForCategories?: SubcontentForCategory[];
	};
}

export interface SubcontentForCategory {
	sys: {
		id: string;
	};
	fields: {
		title: string;
		description: string;
		subcontentCards?: CardSubTopic[];
	};
}

export interface CardSubTopic {
	sys: {
		id: string;
	};
	fields: {
		title: string;
		image?: ContentfulImage[];
		detailPage?: DetailPage;
	};
}

export interface DetailPage {
	sys: {
		id: string;
	};
	fields?: DetailPageFields;
}

export interface DetailPageFields {
	detailTitle: string;
	image?: ContentfulImage[];
	detailBody: DetailBodyItem[];
	source?: string;
	description?: string;
	backButton?: string;
}

export interface DetailBodyItem {
	sys: {
		id: string;
	};
	fields: {
		title: string;
		description: string;
		tip: string;
	};
}

export interface ContentfulImage {
	fields: {
		file: {
			url: string;
			details?: {
				size: number;
				image?: {
					width: number;
					height: number;
				};
			};
			fileName?: string;
			contentType?: string;
		};
		title: string;
		description?: string;
	};
}

export interface ImageAsset {
	sys: { id: string };
	fields: {
		file: { url: string };
	};
}

export interface ButtonEntry {
	sys: { id: string };
	fields: {
		title: string;
		link?: string;
		url?: string;
	};
}

export interface FormSection {
	forms: FormField[];
}
export interface FormField {
	fields: {
		label: string;
		required: boolean;
		width?: string;
	};
}
export type FormData = Record<string, string>;
export type FormErrors = Record<string, string | null>;

export interface FormField {
	fieldId: string;
	label: string;
	fieldType: string;
	placeholder?: string;
	options?: string[];
	required: boolean;
	column?: number;
	width: string;
	order?: number;
	helperText?: string;
}

export interface FormEntry {
	title: string;
	slug: string;
	description?: Document;
	backendApi?: string;
	rightSection?: Document;
	formFields: FormField[];
}

//Download app types || Section-Layout-17
export interface File {
	url: string;
}

export interface Icon {
	fields: {
		file: File;
	};
}

export interface LinkType {
	fields: {
		url: string;
		title: string;
	};
}

export interface Action {
	fields: {
		title: string;
		icon?: Icon;
		link?: LinkType[];
	};
}

export interface PrimaryImage {
	fields: {
		file: File;
	};
}

export interface DataType {
	title?: string;
	subTitle?: Document;
	primaryImage: PrimaryImage[];
	secondaryImage: PrimaryImage[];
	subImages?: PrimaryImage[];
	actions: Action[];
	sectionBackgroundColor?: string;
	description?: Document;
}
export interface DownloadAppProps {
	data: DataType;
}

export interface CommonButtonProps {
	title: string;
	link?: string;
	onClick?: () => void;
	variant?: string;
	size?: "sm" | "md" | "lg" | "";
	width?: string | number;
	fontSize?: string | number;
	padding?: string;
	className?: string;
	style?: React.CSSProperties;
	disabled?: boolean;
	ariaLabel?: string;
	openInNewTab?: boolean;
}

export interface SampleComponentProps {
	slug: string;
}

export type ButtonVariant =
	| "primary"
	| "secondary"
	| "success"
	| "outline"
	| "danger"
	| "outline-primary"
	| "outline-secondary"
	| "link";

export interface FormWithContentProps extends FormComponentData {
	title?: string;
	description?: Document;
}
export interface ErrorLogPayload {
	createdDate: string;
	requestPayloadJson: string;
	message: string;
	type: string;
	stack?: string;
	stackTrace?: string;
	componentName?: string;
	severity: string;
	source?: string;
	modifiedById: string;
	createdById: string;
}

export interface ErrorBoundaryProps {
	children: ReactNode;
	/** Optional static fallback UI */
	fallback?: ReactNode;
}

export interface ErrorBoundaryState {
	hasError: boolean;
	error: Error | null;
}

export interface FormSubmitPayload {
	// createdDate: string;
	slug: string;
	pagename?: string;
	deviceType: string;
	formDataJson: string;
	apiurl: string;
}

export interface FormSubmitResponse {
	success: boolean;
	message: string;
	referenceId?: string;
}

export interface IconTheme {
	width?: string;
	height?: string;
	mobileWidth?: string;
	mobileHeight?: string;
}

export interface DesktopBackgroundDynamicStyles {
	imageDesktopHeight?: string;
	gradient?: string;
}

export type FooterEntry = { fields: FooterData["fields"] };

export interface ExternalLinkModalProps {
	onCancel: () => void;
	onContinue: () => void;
}

export type LayoutName = (typeof LAYOUT_NAMES)[keyof typeof LAYOUT_NAMES];
