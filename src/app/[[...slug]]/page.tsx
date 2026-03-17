import SubNavbarClient from "@/components/sub-navbar/SubNavbarClient";
import { getPage } from "@/services/getPage";
import { documentToReactComponents } from "@contentful/rich-text-react-renderer";
import { resolveSectionComponent } from "@/lib/componentRegistry";
import { getFirstEntry, getPageSlug, getSafeImageSrc } from "@/utils/commonHelper";
import { BreadcrumbEntry, DynamicPageProps, PageData, SectionData, SubNavEntry } from "@/types/pageInterface";
import PageNotFound from "@/components/common/PageNotFound";
import { METADATA, contentfulConstants, UITexts, clientSecret } from "@/utils/constants";
import { getLocaleFromCookies } from "@/lib/locale";
import { Metadata } from "next";
import { INLINES } from "@contentful/rich-text-types";
import type { Options } from "@contentful/rich-text-react-renderer";
import Image from "next/image";
import NavbarClient from "@/components/navbar/NavbarClient";
import FooterClient from "@/components/footer/FooterClient";
import Banner from "@/components/Banner";
import Breadcrumbs from "@/components/breadcrumbs/Breadcrumbs";
import { logApiError } from "@/services/formSubmit.service";
import { convertContentfulToBreadcrumbs } from "@/utils/breadcrumbs/breadcrumbCMSHelper";
import { convertSubNavEntryToConfig } from "@/utils/subNavConfig";
import type { FooterData } from "@/types/footerInterface";
import type { MobileNavConfig, NavbarData } from "@/types/navbar.types";
import { cookies, draftMode } from "next/headers";
import MemberTrasfer from "@/layouts/partner-site/MemberTransfer";
import { redirect } from "next/navigation";
import { decryptPayload } from "@/utils/encryptionHelper";
import "@/styles/ContentLayout.css";

export const dynamic = "force-dynamic";

export async function generateMetadata(props: Readonly<DynamicPageProps>): Promise<Metadata> {
	const params = await props.params;
	const locale = await getLocaleFromCookies();
	let slug = contentfulConstants.homePageSlug;

	if (params?.slug && params.slug.length > 0) {
		slug = getPageSlug(params.slug);
	}

	try {
		const { isEnabled } = await draftMode();
		const page: PageData | null = await getPage(slug, locale, isEnabled);

		return {
			title: page?.fields?.metaTitle || METADATA.defaultTitle,
			description: page?.fields?.metaDescription || METADATA.defaultDescription,
			keywords: page?.fields?.metaKeywords || METADATA.defaultKeywords,
		};
	} catch (error) {
		void logApiError(error, "generateMetadata", { slug, locale });
		return {
			title: METADATA.errorTitle,
			description: METADATA.errorDescription,
			icons: METADATA.errorIcon,
		};
	}
}

const richTextOptions: Options = {
	renderNode: {
		[INLINES.EMBEDDED_ENTRY]: (node) => {
			const iconUrl = node.data.target?.fields?.icon?.fields?.file?.url;
			if (!iconUrl) return null;
			return (
				<span className="me-2 rich-inline-icon">
					<Image src={getSafeImageSrc(iconUrl)} alt={UITexts.icon} fill />
				</span>
			);
		},
	},
};

function isSegmentMatch(storedPath: string, currentSegments: string[]): boolean {
	if (!storedPath) return false;
	const storedSegments = String(storedPath)
		.split("/")
		.filter(Boolean)
		.filter((seg) => seg !== UITexts.secureDocuments);
	return storedSegments.some((seg) => currentSegments.includes(seg));
}

function checkAuthorization(pathname: string, decoded: string[]): boolean {
	const currentSegments = pathname
		.split("/")
		.filter(Boolean)
		.filter((seg) => seg !== UITexts.secureDocuments);
	return decoded.some((storedPath) => isSegmentMatch(storedPath, currentSegments));
}

function getPageBannerData(pageData: PageData) {
	return {
		bannerImage: pageData.fields?.bannerImage || null,
		bannerLogo: pageData.fields?.bannerLogo || null,
		bannerTitle: pageData.fields?.bannerTitle || "",
		bannerOverlayColor: pageData.fields?.bannerOverlayColor || "",
	};
}

async function authorizeSecurePageAccess(
	isSecure: boolean,
	persona: string | null,
	slugParam?: string | string[],
): Promise<boolean> {
	if (!isSecure) return true;
	if (!persona) return false;

	const secureRoot = `/${persona}/secure-documents`;
	const cookieStore = await cookies();
	const tokenCookie = cookieStore.get(UITexts.secureDocToken)?.value;

	if (!tokenCookie) {
		redirect(secureRoot);
	}

	const decoded = await decryptPayload<string[]>(tokenCookie, clientSecret);
	const pathname = `/${Array.isArray(slugParam) ? slugParam.join("/") : slugParam || ""}`;
	const isAuthorized = checkAuthorization(pathname, decoded ?? []);

	if (!isAuthorized) {
		redirect(secureRoot);
	}

	return true;
}
export default async function DynamicPage(props: Readonly<DynamicPageProps>) {
	const params = await props.params;
	const locale = await getLocaleFromCookies();
	let slug = contentfulConstants.homePageSlug;
	if (params?.slug && params.slug.length > 0) {
		slug = getPageSlug(params.slug);
	}
	let pageData: PageData | null = null;

	try {
		const { isEnabled } = await draftMode();
		pageData = await getPage(slug, locale, isEnabled);
	} catch (error) {
		void logApiError(error, "DynamicPage", { slug, locale });
		return <PageNotFound />;
	}

	if (!pageData) {
		return <PageNotFound />;
	}

	const { bannerImage, bannerLogo, bannerTitle, bannerOverlayColor } = getPageBannerData(pageData);
	const sections = pageData.fields?.sections || [];
	const isSecure = pageData.fields?.isSecured || false;
	const persona = Array.isArray(params?.slug) && params.slug.length > 0 ? params.slug[0] : null;

	const hasSecureAccess = await authorizeSecurePageAccess(isSecure, persona, params?.slug);
	if (!hasSecureAccess) {
		return <PageNotFound />;
	}
	const headerEntry = getFirstEntry<NavbarData>(pageData.fields?.header);
	const footerEntry = getFirstEntry<FooterData>(pageData.fields?.footer);
	const subHeaderEntry = getFirstEntry<SubNavEntry>(pageData.fields?.subHeader);
	const breadCrumbEntry = getFirstEntry<BreadcrumbEntry>(pageData.fields?.breadCrumb);
	const subNavConfig = subHeaderEntry ? convertSubNavEntryToConfig(subHeaderEntry) : null;
	const breadcrumbsData = breadCrumbEntry ? convertContentfulToBreadcrumbs(breadCrumbEntry) : [];
	const memberTransferData = pageData.fields?.memberTransferData || null;

	const shouldRenderHeader = Boolean(headerEntry?.fields);
	const shouldRenderSubNav = Boolean(subHeaderEntry?.fields);
	const shouldRenderFooter = Boolean(footerEntry?.fields);
	const shouldRenderBreadcrumbs = breadcrumbsData.length > 0;
	return (
		<>
			{/* MAIN CONTENT */}
			{/* <SecureDocTokenWatcher slug={slug} isSecure={isSecure} /> */}
			{shouldRenderHeader && (
				<header>
					<NavbarClient
						navData={{
							desktopNavData: headerEntry as NavbarData,
							MobileNavData: (subNavConfig ?? {}) as MobileNavConfig,
						}}
						locale={locale}
					/>
				</header>
			)}
			{slug !== contentfulConstants.homePageSlug && (
				<>
					{shouldRenderSubNav && subNavConfig && <SubNavbarClient subNavConfig={subNavConfig} />}
					{bannerImage && (
						<Banner
							bannerImage={bannerImage}
							bannerLogo={bannerLogo}
							bannerTitle={bannerTitle}
							bannerOverlayColor={bannerOverlayColor}
						/>
					)}
					{shouldRenderBreadcrumbs && <Breadcrumbs breadcrumbsData={breadcrumbsData} />}
				</>
			)}
			<main>
				{pageData?.fields && (
					<div className="container-xxl">
						<div className="px-md-3 px-1 ">
							{pageData.fields.title && (
								<h1 className="text-primary page-heading pt-0 p-60 fw-semibold text-styles text-h1 main-title">
									{pageData.fields.title}
								</h1>
							)}

							{pageData.fields.subTitle && (
								<div className="text-body main-subtitle rich-data mb-0">
									{documentToReactComponents(pageData.fields.subTitle, richTextOptions)}
								</div>
							)}
						</div>
					</div>
				)}
				<div>
					<div>
						{await Promise.all(
							sections?.map(async (section: SectionData, index: number) => {
								try {
									const layout = section.fields?.layout;
									const Component = await resolveSectionComponent(layout);
									if (!Component) {
										void logApiError(
											new Error(`${UITexts.sectionResolver} ${layout}`),
											"DynamicPage - section resolve",
											{ layout, index },
										);
										return null;
									}
									return <Component key={`${layout}-${index}`} data={section.fields} />;
								} catch (error) {
									void logApiError(error, "DynamicPage - section render", {
										section,
										index,
									});
									return null;
								}
							}),
						)}
					</div>
					{memberTransferData && <MemberTrasfer data={memberTransferData} />}
					<div className="container-xxl">
						<div className="px-md-3 px-1">
							{pageData?.fields?.lastUpdatedDate && (
								<p className="text-body mt-1 text-end">
									{UITexts.dateText}{" "}
									{new Date(pageData?.fields?.lastUpdatedDate).toLocaleDateString("en-US", {
										month: "2-digit",
										day: "2-digit",
										year: "numeric",
									})}
								</p>
							)}{" "}
						</div>
					</div>
				</div>
				{shouldRenderFooter && <FooterClient data={footerEntry as FooterData} />}
			</main>
		</>
	);
}
