import { logApiError } from "@/services/formSubmit.service";
import { LAYOUT_NAMES } from "../utils/constants";
import type { LayoutName } from "../types/types";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type SectionComponent = React.ComponentType<{ data: any }>;
export type SectionLoader = () => Promise<{ default: SectionComponent }>;

const registry: Record<LayoutName, SectionLoader> = {
	[LAYOUT_NAMES.DYNAMIC_FORM]: () => import("@/layouts/common/DynamicForm"),
	[LAYOUT_NAMES.SPLIT_CONTENT_SECTION]: () => import("@/layouts/common/SplitContentLayout"),
	[LAYOUT_NAMES.ACTION_BUTTON_COMPONENT]: () => import("@/layouts/provider/RenderActionButton"),
	[LAYOUT_NAMES.SECURE_DOCUMENT_PORTAL]: () => import("@/layouts/provider/SecureDoc"),
	[LAYOUT_NAMES.PARTNER_SITES_SECTION]: () => import("@/layouts/member/PartnerSitesLayout"),
	[LAYOUT_NAMES.FAQ_SECTION]: () => import("@/layouts/common/FaqLayout"),
	[LAYOUT_NAMES.LANGUAGE_BASED_DOCUMENT_SECTION]: () => import("@/layouts/member/DocumentsByLanguageLayout"),
	[LAYOUT_NAMES.STANDARD_CONTENT_SECTION]: () => import("@/layouts/common/ContentLayout"),
	[LAYOUT_NAMES.FORM_AND_CONTENT_SECTION]: () => import("@/layouts/broker/FormWithContentLayout"),
	[LAYOUT_NAMES.HERO_BANNER_SECTION]: () => import("@/layouts/home/Banner"),
	[LAYOUT_NAMES.DYNAMIC_IMAGE_CARD_SECTION]: () => import("@/layouts/common/DynamicCardsWithImageLayout"),
	[LAYOUT_NAMES.NARRATIVE_BACKGROUND_SECTION]: () => import("@/layouts/about-us/ContentWithBackground"),
	[LAYOUT_NAMES.SITE_SEARCH_SECTION]: () => import("@/layouts/home/SearchLayout"),
	[LAYOUT_NAMES.LATEST_NEWS_FEED]: () => import("@/layouts/home/LatestNews"),
	[LAYOUT_NAMES.TELEDENTISTRY_FEATURE]: () => import("@/layouts/home/Teledentistry"),
	[LAYOUT_NAMES.DOWNLOAD_APP_SECTION]: () => import("@/layouts/home/DownloadApp"),
	[LAYOUT_NAMES.CERTIFICATES]: () => import("@/layouts/common/Certificates"),
	[LAYOUT_NAMES.MULTI_STEP_SURVEY]: () => import("@/layouts/common/SurveyLayout"),
	[LAYOUT_NAMES.SINGLE_COLUMN_POLICY_SECTION]: () => import("@/layouts/about-us/SingleColumnSectionedLayout"),
	[LAYOUT_NAMES.DROPDOWN_FORM_AND_CONTENT]: () => import("@/layouts/member/DropdownFormWithContent"),
	[LAYOUT_NAMES.DOCUMENT_DOWNLOAD_SECTION]: () => import("@/layouts/member/DownloadLayout"),
	[LAYOUT_NAMES.ACCORDION_CONTENT_LIST]: () => import("@/layouts/common/AccordiansLayout"),
	[LAYOUT_NAMES.CONTENT_WITH_ACTION_CARDS]: () => import("@/layouts/common/ContentWithActionCards"),
	[LAYOUT_NAMES.ACCORDION_AND_CARD_GALLERY]: () => import("@/layouts/common/AccordiansAndCardsLayout"),
	[LAYOUT_NAMES.VIDEO_RESOURCE_SECTION]: () => import("@/layouts/provider/VideoLayout"),
	[LAYOUT_NAMES.RIBBON_HIGHLIGHT_SECTION]: () => import("@/layouts/provider/BrushRibbonLayout"),
	[LAYOUT_NAMES.NEWSLETTER]: () => import("@/layouts/provider/NewsLetter"),
	[LAYOUT_NAMES.COMPLIANCE_STEP_GUIDE]: () => import("@/layouts/provider/ComplianceSteps"),
	[LAYOUT_NAMES.TRAINING_SURVEY]: () => import("@/layouts/provider/TrainingSurvey"),
	[LAYOUT_NAMES.BACKGROUND_IMAGE_CARD]: () => import("@/layouts/provider/BackgroundImageCard"),
	[LAYOUT_NAMES.SIMPLE_FEEDBACK_SURVEY]: () => import("@/layouts/member/SurveyLayoutWithoutStepper"),
	[LAYOUT_NAMES.ICON_AND_CARD_SECTION]: () => import("@/layouts/member/CardsWithIconsSection"),
	[LAYOUT_NAMES.RESOURCE_CARD_SECTION]: () => import("@/layouts/member/CardsSection"),
	[LAYOUT_NAMES.CONTENT_AND_IMAGE_SECTION]: () => import("@/layouts/member/ContentWithImageSection"),
	[LAYOUT_NAMES.DOWNLOAD_US_SECTION]: () => import("@/layouts/member/StateSiteDownloadSection"),
	[LAYOUT_NAMES.STATE_SITES_ADDRESS_SECTION]: () => import("@/layouts/member/StateSitesAddressSection"),
	[LAYOUT_NAMES.STATE_SITE_SECTION]: () => import("@/layouts/member/StateSitesAddressSection"),
	[LAYOUT_NAMES.STATE_SITES_ADDITIONAL_NOTICES_SECTION]: () =>
		import("@/layouts/member/StateSitesAdditionalNoticesSection"),
	[LAYOUT_NAMES.NEWSLETTER_SERVER]: () => import("@/components/NewslettersServer"),
	[LAYOUT_NAMES.SITEMAP_SECTION]: () => import("@/layouts/common/SitemapLayout"),
		[LAYOUT_NAMES.CAREER_OPPORTUNITIES]: () => import("@/layouts/common/Careers"),
		[LAYOUT_NAMES.IMPORTANT_NOTICES_SECTION]: () =>
			import("@/layouts/common/ImportantNoticesSection"),
		[LAYOUT_NAMES.SECURE_DOCUMENT_CONTENT]: () => import("@/layouts/provider/SecureDocumentContent"),
	};

export async function resolveSectionComponent(layoutName?: string) {
	if (!layoutName) return null;

	if (!(layoutName in registry)) {
		void logApiError(
			new Error(`No component found for layout: ${layoutName}`),
			"componentRegistry - resolveSectionComponent",
			{ layoutName },
		);
		return null;
	}

	const loader = registry[layoutName as LayoutName];
	if (!loader) {
		void logApiError(
			new Error(`No component found for layout: ${layoutName}`),
			"componentRegistry - resolveSectionComponent",
			{ layoutName },
		);
		return null;
	}

	try {
		const resolvedModule = await loader();
		return resolvedModule.default;
	} catch (err) {
		void logApiError(err, "componentRegistry - resolveSectionComponent", {
			layoutName,
		});
		return null;
	}
}
