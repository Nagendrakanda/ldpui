"use client";
import Link from "next/link";
import Image from "next/image";
import SocialLinks from "./SocialLinks";
import {
	DesktopColumnSectionProps,
	FooterClientProps,
	LinkItem,
	MobileColumnSectionProps,
} from "@/types/footerInterface";
import BackToTopSection from "@/components/common/BackToTopButton";
import { getLinkTarget, getSafeImageSrc } from "@/utils/commonHelper";
import { SIZE, UITexts } from "@/utils/constants";
import "@/styles/FooterClient.css";

const DesktopColumnSection: React.FC<DesktopColumnSectionProps> = ({ title = "", data = [] }) => {
	return (
		<div aria-label={title ? `${title} ${UITexts.navigation}` : UITexts.navigation}>
			<ul className="list-unstyled ">
				{title ? (
					<li>
						<h2 className="fs-5 fw-semibold text-white-90 footer-heading-title">{title}</h2>
					</li>
				) : null}
				{data.map((link, index) => {
					if (!link?.href) {
						return null;
					}

					return (
						<li key={`${link.text}-${index}`} className="py-1">
							<Link
								href={link?.href ?? ""}
								className="text-decoration-none text-white-90 fs-6 back-to-top-btn"
								target={getLinkTarget(link.isInternal)}
								rel={UITexts.noopenerNoreferrer}
							>
								{link.text}
							</Link>
						</li>
					);
				})}
			</ul>
		</div>
	);
};

const MobileColumnSection: React.FC<MobileColumnSectionProps> = ({ title = "", data = [] }) => {
	return (
		<div className="col-12 col-md-4">
			{title ? <h2 className="fs-5 fw-semibold text-white-70 mb-3">{title}</h2> : null}

			<ul className="list-unstyled mb-0">
				{data.map((link, linkIndex) => {
					if (!link?.href) {
						return null;
					}

					return (
						<li key={`${link.text}-${linkIndex}`} className="mb-3 mb-md-2 footer-text">
							<Link
								href={link?.href ?? ""}
								className="text-white-90 text-decoration-none back-to-top-btn"
								target={getLinkTarget(link.isInternal)}
								rel={UITexts.noopenerNoreferrer}
							>
								{link.text}
							</Link>
						</li>
					);
				})}
			</ul>
		</div>
	);
};

const FooterClient: React.FC<FooterClientProps> = ({ data }) => {
	if (!data) return null;

	const FooterData = data?.fields;

	const backToTop = FooterData?.actions?.fields;

	const imageUrl = FooterData?.footerImg?.fields?.file?.url;

	const fLinks = FooterData?.footerSectionLinks?.map((section) => ({
		[section.fields.title]: section?.fields?.links?.map((link) => ({
			text: link?.fields?.title,
			href: link?.fields?.url,
			isInternal: link?.fields?.isInternal,
		})),
	}));

	const bLinks = FooterData?.footerBottomLinks?.map((item) => ({
		text: item?.fields?.title,
		href: item?.fields?.url,
		isInternal: item?.fields?.isInternal,
	}));

	const Smlinks = FooterData?.footerSmLink?.map((item) => ({
		icon: { url: item?.fields?.files?.fields?.file?.url },
		label: item?.fields?.title,
		title: item?.fields?.toolTip,
		toolTip: item?.fields?.toolTip,
		href: item?.fields?.url,
		isInternal: item?.fields?.isInternal,
	}));

	const cptext = FooterData?.footerCpSection;
	return (
		<footer className="bg-nav footer-section" role={UITexts.contentinfo} aria-label={UITexts.siteFooter}>
			<div className="container-xxl">
				<div className="d-none d-lg-flex justify-content-between text-white px-md-4">
					<div>
						<Image
							src={getSafeImageSrc(imageUrl)}
							height={SIZE.thirtySix}
							width={SIZE.oneHundredAndSixtyNine}
							alt={UITexts.libertyDentalPlanLogo}
							priority
							className="mb-3 obj-fit-contain"
						/>
						<div aria-label={UITexts.socialMediaLinks}>
							<SocialLinks socialLinks={Smlinks} />
						</div>
					</div>

					<div className="d-flex justify-content-between col-md-7 ">
						{fLinks?.map((sectionObj, index) => {
							const title = Object.keys(sectionObj)?.[0] ?? "";
							const safeTitle = title && title !== "undefined" ? title : "";
							const links = sectionObj?.[title] as LinkItem[];

							return (
								<DesktopColumnSection key={`${safeTitle}-${index}`} title={safeTitle} data={links} />
							);
						})}
					</div>

					{backToTop && (
						<div className="d-flex align-items-start" aria-label={UITexts.backToTop}>
							<BackToTopSection title={backToTop.title} iconUrl={backToTop?.icon?.fields?.file?.url} />
						</div>
					)}
				</div>

				<div className="d-lg-none ">
					<div className="d-flex justify-content-between mb-3 align-items-start mb-3">
						<Image
							src={getSafeImageSrc(imageUrl)}
							height={SIZE.thirtySix}
							width={SIZE.oneHundredAndSixtyNine}
							alt={UITexts.libertyDentalPlanLogo}
							priority
							className="obj-fit-contain"
						/>
						{backToTop ? (
							<BackToTopSection title={backToTop.title} iconUrl={backToTop?.icon?.fields?.file?.url} />
						) : null}
					</div>

					<div
						className="mb-4 d-flex justify-content-between align-items-start mb-3"
						aria-label={UITexts.socialMediaLinks}
					>
						<SocialLinks socialLinks={Smlinks} />
					</div>

					<div className="w-100 d-flex flex-column flex-md-row justify-content-md-between gap-3">
						{fLinks?.map((sectionObj, index) => {
							const title = Object.keys(sectionObj)?.[0] ?? "";
							const safeTitle = title && title !== "undefined" ? title : "";
							const links = sectionObj?.[title] as LinkItem[];

							return <MobileColumnSection key={`${title}-${index}`} title={safeTitle} data={links} />;
						})}
					</div>
				</div>

				<div className="border-top border-secondary mt-4 pb-4 px-md-4">
					<div className="d-lg-none mt-4">
						<ul className="list-unstyled mb-3 back-to-top-btn d-flex flex-column gap-2">
							{bLinks?.map((link: LinkItem, index: number) => (
								<li key={`${link.text}-${index}`}>
									<Link
										href={link.href}
										className="text-white-90 text-decoration-none back-to-top-btn"
									>
										{link.text}
									</Link>
								</li>
							))}
						</ul>

						<p className="text-secondary small mb-0">{cptext}</p>
					</div>

					<div className="d-none d-lg-flex mt-4 justify-content-between align-items-center subfooter-wrapper">
						<div className="text-secondary text-white-90 subfooter-text">{cptext}</div>
						<div className="d-flex gap-4 subfooter-links">
							{bLinks?.map((link: LinkItem, index: number) => (
								<Link
									key={`${link.text}-${index}`}
									href={link.href}
									className="sub-footer-text text-decoration-none text-white-90 back-to-top-btn"
								>
									{link.text}
								</Link>
							))}
						</div>
					</div>
				</div>
			</div>
		</footer>
	);
};
export default FooterClient;
