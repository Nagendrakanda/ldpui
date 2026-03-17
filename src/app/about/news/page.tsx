export const dynamic = "force-dynamic";
import NewsSectionLayout from "@/layouts/common/NewsSectionLayout";
import NavbarServer from "@/components/navbar/NavbarServer";
import SubNavbarServer from "@/components/sub-navbar/SubNavbarServer";
import FooterServer from "@/components/footer/FooterServer";
import PageNotFound from "@/components/common/PageNotFound";
import BreadcrumbsServer from "@/components/breadcrumbs/BreadcrumbsServer";
import { getLocaleFromCookies } from "@/lib/locale";
import { getNewsLetters } from "@/services/getNews";
import { getPage } from "@/services/getPage";
import { LAYOUT_NAMES, METADATA, contentfulConstants } from "@/utils/constants";
import type { NewsSectionLayoutProps } from "@/types/newsSectionLayout.types";
import type { PageData, SectionData } from "@/types/pageInterface";
import type { Metadata } from "next";
import { logApiError } from "@/services/formSubmit.service";

const normalizeNewsEntries = (entries: NewsSectionLayoutProps["newsEntries"] = []) =>
	entries.map((entry) => ({
		...entry,
		fields: {
			...entry.fields,
			slug: String(typeof entry.fields.slug === "string" ? entry.fields.slug : entry.sys.id),
		},
	}));

const getNewsSectionData = (sections?: SectionData[]) => {
	if (!sections) return {};
	const section = sections.find((s) => s.fields?.layout === LAYOUT_NAMES.NEWSLETTER_SERVER);
	return (section?.fields ?? {}) as NewsSectionLayoutProps["data"];
};

export default async function CompanyNewsPage() {
	const locale = await getLocaleFromCookies();
	const pageData = (await getPage(contentfulConstants.newsPageSlug, locale)) as PageData | null;
	if (!pageData) return <PageNotFound />;

	const rawNewsEntries = await getNewsLetters(locale);
	const newsEntries = normalizeNewsEntries(rawNewsEntries);

	const newsSectionData = getNewsSectionData(pageData.fields?.sections);
	const bannerImage = pageData.fields?.bannerImage || null;
	const bannerLogo = pageData.fields?.bannerLogo || null;
	const bannerTitle = pageData.fields?.bannerTitle || "";
	const bannerOverlayColor = pageData.fields?.bannerOverlayColor || "";

	return (
		<>
			<NavbarServer />
			<SubNavbarServer
				bannerImage={bannerImage}
				bannerLogo={bannerLogo}
				bannerTitle={bannerTitle}
				bannerOverlayColor={bannerOverlayColor}
				showBreadcrumbs={false}
			/>
			<BreadcrumbsServer />
			<main>
				<NewsSectionLayout data={newsSectionData} newsEntries={newsEntries} />
				<FooterServer />
			</main>
		</>
	);
}

export async function generateMetadata(): Promise<Metadata> {
	const locale = await getLocaleFromCookies();
	try {
		const pageData = (await getPage(contentfulConstants.newsPageSlug, locale)) as PageData | null;
		return {
			title: pageData?.fields?.metaTitle || METADATA.defaultTitle,
			description: pageData?.fields?.metaDescription || METADATA.defaultDescription,
			keywords: pageData?.fields?.metaKeywords || METADATA.defaultKeywords,
		};
	} catch (error) {
		void logApiError(error, "generateMetadata", { error });
		return {
			title: METADATA.errorTitle,
			description: METADATA.errorDescription,
			icons: METADATA.errorIcon,
		};
	}
}
