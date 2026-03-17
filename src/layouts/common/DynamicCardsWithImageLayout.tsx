"use client";

import { documentToReactComponents } from "@contentful/rich-text-react-renderer";
import Image from "next/image";
import { DynamicCardsWithImageProps, RenderButtonProps } from "@/types/dynamicCardsWithImage.types";
import type { RenderImageLocalProps } from "@/types/dynamicCardsWithImage.types";
import "@/styles/HomePage.css";
import { BackgroundClassMap, getHeaderTextClass, getLinkTarget, getSafeImageSrc } from "@/utils/commonHelper";
import { UITexts } from "@/utils/constants";
import Link from "next/link";
import { useIsMobile, useIsTab } from "@/utils/useIsMobile";
import CardsList from "@/components/common/ContentWithBackgroundCard";
import { usePathname } from "next/navigation";

function RenderButton({ button, buttonData, buttonColor, buttonBgColor, image }: Readonly<RenderButtonProps>) {
	if (!buttonData?.url) return null;
	return (
		<div
			className={`${image ? "pb-1 pb-lg-4 justify-content-center" : "pb-4 justify-content-center justify-content-md-center"} d-flex ${
				image ? " justify-content-md-start " : ""
			} w-100`}
		>
			<Link
				href={buttonData?.url || "#"}
				className={`btn-lg home-btn-radius section-button   ${
					buttonColor === "foundation-blue" ? "text-primary " : "text-white "
				} ${
					buttonBgColor === "white"
						? "bg-white section-border app-btn app-btn--btn-outline btn-outlined"
						: "bg-primary bg-primary-focus app-btn"
				} d-inline-flex align-items-center `}
				aria-label={`Learn more about ${button?.title}`}
				target={getLinkTarget(buttonData?.isInternal)}
				rel={buttonData?.isInternal ? undefined : UITexts.noopenerNoreferrer}
			>
				{button?.title}
			</Link>
		</div>
	);
}

function RenderImage({ image, imageUrl, path }: Readonly<RenderImageLocalProps>) {
	if (!image) return null;
	return (
		<div className="col-12 col-lg-6 order-1 order-lg-2 d-flex align-items-lg-end">
			<div className={`position-relative image-container w-100 `}>
				<Image
					src={getSafeImageSrc(imageUrl)}
					alt={image?.title || UITexts.image}
					fill
					className={`object-fit-contain image-position-bottom`}
				/>
			</div>
		</div>
	);
}

export default function DynamicCardsWithImage({ data }: Readonly<DynamicCardsWithImageProps>) {
	const isMobile = useIsMobile();
	const isTab = useIsTab();
	const isMobileOrTab = isMobile || isTab;
	const path = usePathname();

	if (!data) return null;

	const title = data?.title;
	const description = data?.description;
	const image = data?.primaryImage?.[0]?.fields ?? null;
	const button = data?.actions?.[0]?.fields ?? {};
	const buttonData = button?.link?.[0]?.fields ?? undefined;
	const buttonColor = button?.theme?.[0]?.fields?.dynamicStyles?.textColor || "";
	const buttonBgColor = button?.theme?.[0]?.fields?.dynamicStyles?.backgroundColor || "";

	const dynamicStyles = data?.theme?.[0]?.fields?.dynamicStyles || {};
	const showImageInMobile = dynamicStyles?.showImageInMobile ?? true;

	const backgroundClass = BackgroundClassMap[dynamicStyles?.backgroundColor ?? ""] ?? UITexts.bgWhite;

	const cards = data?.cards || [];
	const sections = data?.sections || [];

	const imageUrl = image?.file?.url || "";
	const shouldRenderImage = Boolean(image) && (showImageInMobile || !isMobileOrTab);

	const wrapperClass = shouldRenderImage
		? ["d-lg-flex", "", dynamicStyles?.imagePosition === "right" ? "" : "flex-lg-row-reverse"]
				.filter(Boolean)
				.join(" ")
		: "d-flex justify-content-center";

	const headerColorClass = getHeaderTextClass(dynamicStyles?.headerColor);

	return (
		<section
			className={` d-flex align-items-center ${backgroundClass} section-layout`}
			aria-labelledby={UITexts.ourplansHeading}
		>
			<div className="container-xxl">
				<div className={`w-100 ${wrapperClass} px-md-3 mx-1`}>
					{/* content  */}
					<div
						className={`col-12 d-flex justify-content-center flex-column order-1 order-lg-1 ${
							shouldRenderImage
								? "col-lg-6 align-items-start image-card-margin-top"
								: "align-items-start align-items-md-center text-md-center  card-margin-top"
						}`}
					>
						{/* title  */}
						{title && <h2 className={`pt-4 section-heading w-100 ${headerColorClass}`}>{title}</h2>}
						{/* description  */}
						{description && (
							<div
								className={`text-secondary section-content w-100 ${image ? "" : "mb-2"}  ${
									dynamicStyles?.contentColor === "white" ? "text-white" : "text-body"
								}`}
							>
								{documentToReactComponents(description)}
							</div>
						)}

						{cards && cards.length > 0 && (
							<div
								className={`home-bullet-list ${shouldRenderImage ? "benefits-vertical" : "benefits-grid text-wrap"}`}
							>
								<CardsList
									cards={cards}
									isMobile={isMobileOrTab}
									image={shouldRenderImage}
									dynamicStyles={dynamicStyles}
								/>
							</div>
						)}
						{sections.length > 0 && (
							<div className=" mx-1 ">
								{sections.map((section, index) => {
									const sectionTitle = section.fields?.title;
									const sectionCards = section.fields?.cards || [];
									if (!sectionTitle && sectionCards.length === 0) return null;

									return (
										<div key={`${sectionTitle ?? "section"}-${index}`} className="mb-4">
											{sectionTitle && (
												<h2
													className={`section-heading mb-2 py-0 mt-20 w-100 ${headerColorClass}`}
												>
													{sectionTitle}
												</h2>
											)}
											{sectionCards.length > 0 && (
												<div
													className={`home-bullet-list mt-0 ${shouldRenderImage ? "benefits-vertical" : "benefits-grid text-wrap"}`}
												>
													<CardsList
														cards={sectionCards}
														isMobile={isMobileOrTab}
														image={false}
														dynamicStyles={dynamicStyles}
													/>
												</div>
											)}
										</div>
									);
								})}
							</div>
						)}

						<RenderButton
							button={button}
							buttonData={buttonData}
							buttonColor={buttonColor}
							buttonBgColor={buttonBgColor}
							image={shouldRenderImage}
						/>
					</div>

					{shouldRenderImage && <RenderImage image={image} imageUrl={imageUrl} path={path} />}
				</div>
			</div>
		</section>
	);
}
