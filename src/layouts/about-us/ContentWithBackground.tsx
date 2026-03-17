"use client";
import { documentToReactComponents } from "@contentful/rich-text-react-renderer";
import Image from "next/image";
import { DynamicCardsWithImageProps } from "@/types/dynamicCardsWithImage.types";
import "@/styles/HomePage.css";
import {
	BackgroundClassMap,
	BREAKPOINTS,
	getDesktopBackgroundStyle,
	getHeaderTextClass,
	getLinkTarget,
	getSafeImageSrc,
} from "@/utils/commonHelper";
import { SIZE, UITexts } from "@/utils/constants";
import Link from "next/link";
import CardsList from "@/components/common/ContentWithBackgroundCard";
import { useIsMobile } from "@/utils/useIsMobile";
import { useEffect, useState } from "react";

export default function ContentWithBackground({ data }: Readonly<DynamicCardsWithImageProps>) {
	const isMobile = useIsMobile();

	const [isBelowLg, setIsBelowLg] = useState(false);

	const title = data?.title;
	const description = data?.description;
	const image = data?.primaryImage?.[0]?.fields || null;
	const mobileImage = data?.primaryImage?.[1]?.fields || null;
	const button = data?.actions?.[0]?.fields;
	const buttonData = button?.link?.[0]?.fields;
	const buttonColor = button?.theme?.[0]?.fields?.dynamicStyles?.textColor || "";
	const buttonBgColor = button?.theme?.[0]?.fields?.dynamicStyles?.backgroundColor || "";

	const dynamicStyles = data?.theme?.[0]?.fields?.dynamicStyles || {};

	const backgroundClass = BackgroundClassMap[dynamicStyles?.backgroundColor ?? ""] ?? UITexts.bgWhite;

	const cards = data?.cards || [];

	const imageUrl = image?.file?.url || "";
	const mobileImageUrl = mobileImage?.file?.url || null;

	const imagePosition = dynamicStyles?.imagePosition || "right ";

	const headerColorClass = getHeaderTextClass(dynamicStyles?.headerColor);

	useEffect(() => {
		const onResize = () => setIsBelowLg(window.innerWidth < BREAKPOINTS.lg);
		window.addEventListener("resize", onResize);
		onResize();
		return () => window.removeEventListener("resize", onResize);
	}, []);

	// Desktop layout: image as background on the right with optional gradient overlay
	const desktopBackgroundStyle = isBelowLg
		? undefined
		: getDesktopBackgroundStyle(isMobile, imageUrl, imagePosition, dynamicStyles);
	// css conditions
	const hasImage = !!image;
	const showDesktopImage = hasImage && !isBelowLg;
	const showMobileImage = hasImage && isBelowLg && !!mobileImageUrl;

	const isWhiteContent = dynamicStyles?.contentColor === "white";
	const isPrimaryButtonText = buttonColor === "foundation-blue";
	const isWhiteButtonBg = buttonBgColor === "white";

	const renderTitle = () =>
		title ? (
			<h2 className={`pt-4 section-heading ${image && !isMobile ? "mb-3" : " mb-1 "} ${headerColorClass}`}>
				{title}
			</h2>
		) : null;

	const renderDescription = () =>
		description ? (
			<div
				className={`text-secondary section-content ${
					image && !isMobile ? "" : "mb-4"
				} ${isWhiteContent ? "text-white" : "text-body"}`}
			>
				{documentToReactComponents(description)}
			</div>
		) : null;

	const renderMobileImage = () => {
		if (!showMobileImage) return null;
		const selectedImageUrl = isBelowLg ? mobileImageUrl : imageUrl;
		if (!selectedImageUrl) return null;
		return (
			<div className="col-12 d-flex justify-content-center mt-4 ">
				<div className="position-relative w-100 mobile-image-wrapper rounded-3">
					<Image
						src={getSafeImageSrc(selectedImageUrl)}
						alt={image?.title || UITexts.image}
						width={SIZE.fourHundred}
						height={SIZE.threeHundred}
						className="w-100 h-auto object-fit-contain content-with-bg-mobile-image"
						priority
					/>
				</div>
			</div>
		);
	};
	if (!data) return null;
	return (
		<section
			className={`d-flex align-items-center ${backgroundClass} section-layout content-with-background-section container-xxl`}
			style={desktopBackgroundStyle}
			aria-labelledby={UITexts.ourplansHeading}
		>
			<div className="px-md-3 px-1">
				<div className={`w-100`}>
					{/* content  */}
					<div
						className={`col-12 d-flex justify-content-center flex-column order-1 ${
							showDesktopImage ? "col-lg-9 align-items-start" : "align-items-start"
						}`}
					>
						{/* title  */}
						{renderTitle()}

						{/* description  */}
						{renderDescription()}

						{cards && cards.length > 0 && (
							<div
								className={` mb-2 home-bullet-list d-flex ${
									image && !isMobile ? "flex-column" : "row text-center justify-content-center mb-2"
								}`}
							>
								<CardsList
									cards={cards}
									isMobile={isMobile}
									image={!!image}
									dynamicStyles={dynamicStyles}
								/>
							</div>
						)}

						{button?.title && (
							<div
								className={`pb-4 d-flex justify-content-center ${
									image ? "justify-content-lg-start" : ""
								} w-100`}
							>
								<Link
									href={buttonData?.url || "#"}
									className={`btn-lg rounded-pill section-button mt-3  ${
										isPrimaryButtonText ? "text-primary" : "text-white "
									} ${
										isWhiteButtonBg
											? "bg-white section-border btn-outlined "
											: "bg-primary bg-primary-focus"
									} d-inline-flex align-items-center `}
									aria-label={`Learn more about ${button?.title}`}
									target={getLinkTarget(buttonData?.isInternal)}
									rel={buttonData?.isInternal ? undefined : UITexts.noopenerNoreferrer}
								>
									{button?.title}
								</Link>
							</div>
						)}
					</div>

					{/* Mobile only: Image appears below content */}
					{renderMobileImage()}
				</div>
			</div>
		</section>
	);
}
