import type { ContentfulFormField } from "./dynamicForm.types";
import type { Document } from "@contentful/rich-text-types";

type SuccessIconAsset = {
	fields?: {
		file?: { url?: string };
		title?: string;
	};
};

type SuccessCardFields = {
	title?: string;
	content?: Document;
	subTitle?: Document;
	icons?: Array<{
		fields?: {
			icon?: SuccessIconAsset;
		};
	}>;
};

export interface ButtonEntry {
	fields?: {
		slug?: string;
		title?: string;
		type?: string[];
		link?: Array<{ fields?: { url?: string } }>;
	};
}

export interface MemberTransferFields {
	slug?: string;
	pageTitle?: string;
	description?: Document;
	formSuccessMessage?:
		| string
		| {
				fields?: SuccessCardFields & {
					card?: { fields?: SuccessCardFields };
				};
		  };
	formSuccessMessageName?:
		| string
		| {
				fields?: SuccessCardFields & {
					card?: { fields?: SuccessCardFields };
				};
		  };
	step1Title?: string;
	step1BasicFields?: ContentfulFormField[];
	step1AdvancedFields?: ContentfulFormField[];
	step1Buttons?: ButtonEntry[];
	step2Title?: string;
	step2TableColumns?: Array<{ key: string; label: string }>;
	step2Buttons?: ButtonEntry[];
	step2EmptyMessage?: string | Document;
	step3Title?: string;
	officeDetailsTitle?: string;
	officeDetailsFields?: ContentfulFormField[];
	memberDetailsTitle?: string;
	memberDetailsFields?: ContentfulFormField[];
	step3Buttons?: ButtonEntry[];
	step3BottomText?: string;
	cards?: Array<{
		fields?: SuccessCardFields;
	}>;
	icons?: Array<{
		fields?: {
			title?: string;
			file?: {
				url?: string;
			};
		};
	}>;
	completedStepIcon?: {
		fields?: {
			title?: string;
			file?: {
				url?: string;
			};
		};
	};
	necessaryIcons?: Array<{
		fields?: {
			title?: string;
			file?: {
				url?: string;
			};
		};
	}>;
}

export type ProviderSearchResponse = Array<{
	officeNumber?: string;
	officeName?: string;
	latitude?: number;
	longitude?: number;
	officeAddress1?: string;
	officeCity?: string;
	officeState?: string;
	officeZip?: string;
	officeCounty?: string;
	officeHours?: Record<string, { start_time?: string; end_time?: string }>;
	contactPhone?: string;
	contactExt?: string | null;
	wheelchairAccess?: boolean | null;
	wheelchairAccessParking?: boolean | null;
	wheelchairAccessExterior?: boolean | null;
	wheelchairAccessInterior?: boolean | null;
	wheelchairAccessRestroom?: boolean | null;
	wheelchairAccessExamRoom?: boolean | null;
	wheelchairAccessEquipment?: boolean | null;
	publicTransportAccess?: boolean | null;
	officeEmail?: string | null;
	officeWebsite?: string | null;
	extendedHours?: string | null;
	acceptingNewPatients?: boolean;
	distance?: string | number;
	fullName?: string;
	firstName?: string;
	lastName?: string;
	providerSuffix?: string;
	providerNumber?: string;
	providerNpi?: string;
	providerId?: number;
	gender?: string | null;
	providerSpecialties?: string[];
	languages?: string[];
	specialNeeds?: string[];
	race?: string | null;
	ethnicity?: string | null;
	treatPregnant?: boolean | null;
	treat0To3Years?: boolean | null;
	specialNeedsBoolean?: boolean | null;
	platinumOffice?: boolean | null;
	teledentistry?: boolean | null;
	boardCertification?: string[];
	licenseNumber?: string | null;
	providerLanguagesCode?: string[];
	culturalCompetency?: boolean | null;
	planId?: number;
	categoryRank?: number;
	officeLanguages?: string[];
	memberAgeYearMin?: number;
	memberAgeYearMax?: number;
}>;

export type ProviderResult = {
	id: string;
	name: string;
	officeNumber: string;
	officeName: string;
	officeAddress1: string;
	officeCity: string;
	officeState: string;
	officeZip: string;
	contactPhone: string;
	acceptingNewPatients: boolean;
	distanceMiles: string;
	providerNumber: string;
	providerNpi: string;
	providerId: string;
	rawProvider?: ProviderSearchResponse[number];
};

export type SearchPayloadValue = string | number | boolean | string[] | number[];
export type SearchPayload = Record<string, SearchPayloadValue>;
export type ButtonLike = { fields?: { title?: string } };
export type MemberTransferViewModel = {
	fields?: MemberTransferFields;
	openSteps: { 1: boolean; 2: boolean; 3: boolean };
	toggleStep: (step: 1 | 2 | 3) => void;
	completedSteps: { 1?: boolean; 2?: boolean; 3?: boolean };
	completedStepIconUrl: string;
	visibleStep1Fields: ContentfulFormField[];
	renderRadioField: (field: ContentfulFormField) => React.ReactNode;
	renderField: (field: ContentfulFormField) => React.ReactNode;
	showAdvanced: boolean;
	step1AdvancedFields: ContentfulFormField[];
	setShowAdvanced: React.Dispatch<React.SetStateAction<boolean>>;
	step1AdvanceBtn?: ButtonLike;
	step1SearchBtn?: ButtonLike;
	step1CancelBtn?: ButtonLike;
	isStep1RequiredFieldsFilled: boolean;
	isSubmitting: boolean;
	handleSearch: () => Promise<void>;
	handleCancel: () => void;
	submitError: string;
	searchResults: ProviderResult[];
	detailsProvider: ProviderResult | null;
	isDetailsModalOpen: boolean;
	acceptingIconUrl?: string;
	notAcceptingIconUrl?: string;
	openProviderDetails: (provider: ProviderResult) => void;
	closeProviderDetails: () => void;
	showStep2SelectedSummary: boolean;
	step2ResultsContent: React.ReactNode;
	selectedProvider: ProviderResult | null;
	totalPages: number;
	currentPage: number;
	handlePageChange: (page: number) => void;
	handleStep2SaveContinue: () => void;
	selectedProviderId: string | null;
	step2SaveBtn?: ButtonLike;
	step2CancelBtn?: ButtonLike;
	openOfficeDetails: boolean;
	setOpenOfficeDetails: React.Dispatch<React.SetStateAction<boolean>>;
	showOfficeDetails: boolean;
	officeDetailsFields: ContentfulFormField[];
	openMemberDetails: boolean;
	setOpenMemberDetails: React.Dispatch<React.SetStateAction<boolean>>;
	memberDetailsFields: ContentfulFormField[];
	step3SubmitBtn?: ButtonLike;
	step3ResetBtn?: ButtonLike;
	isStep3RequiredFieldsFilled: boolean;
	submitFinal: () => Promise<void>;
	formErrors: Record<string, string>;
	submitSuccess: boolean;
	submitSuccessMessage: string;
	handleCloseSuccess: () => void;
	successCardTitle: string;
	successCardSubTitle?: Document;
	successCardIconUrl?: string;
	successCardIconTitle?: string | null;
};
