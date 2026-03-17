"use client";
import React, { useEffect, useState } from "react";
import { documentToReactComponents } from "@contentful/rich-text-react-renderer";
import "@/styles/HomePage.css";
import { BannerData } from "@/types/banner.types";
import { BREAKPOINTS, getSafeImageSrc } from "@/utils/commonHelper";
import { UITexts } from "@/utils/constants";
import Link from "next/link";

const Banner = ({ data }: { data?: BannerData }) => {
	const [isMobile, setIsMobile] = useState(false);

	useEffect(() => {
		const checkScreenSize = () => {
			setIsMobile(window.innerWidth <= BREAKPOINTS.sm);
		};
		window.addEventListener("resize", checkScreenSize);
		checkScreenSize();
		return () => {
			window.removeEventListener("resize", checkScreenSize);
		};
	}, []);

	if (!data) return null;

	const description = data?.subTitle ?? null;
	const description1 = data?.description ?? null;
	const action = data?.actions?.[0]?.fields;
	const link = action?.link?.[0]?.fields;
	const bannerImage = data?.primaryImage?.[0]?.fields;
	const mobileBannerImage = data?.secondaryImage?.[0]?.fields;
	const bannerTheme = data?.theme?.[0]?.fields?.dynamicStyles || {};
	const gradientOverlay = bannerTheme?.bannerGradientOverlay || "";
	const imageUrl = getSafeImageSrc(bannerImage?.file?.url);
	const mobileBannerImageurl = getSafeImageSrc(mobileBannerImage?.file?.url);

	const bannerBGImage = isMobile ? mobileBannerImageurl : imageUrl;
	const currentImage = isMobile ? mobileBannerImage : bannerImage;
	const bannerAlt = currentImage?.description?.trim() || currentImage?.title?.trim() || "Banner image";

	const options = {
		renderText: (text: string) => {
			const parts = text.split(/,(.+)/);

			if (parts.length > 1) {
				return (
					<>
						{/* Desktop / Tablet (>= 768px) */}
						<span className="d-none d-md-inline">
							{parts[0]},
							<br />
							{parts[1].trim()}
						</span>

						{/* Mobile (< 768px) */}
						<span className="d-inline d-md-none">{text}</span>
					</>
				);
			}

			return text;
		},
	};

	return (
		<div>
			<section
				className={`banner-section d-flex ${isMobile ? "align-items-start" : "align-items-center"}`}
				aria-labelledby={UITexts.bannerHeading}
				style={
					{
						"--banner-gradient": gradientOverlay,
					} as React.CSSProperties
				}
			>
				{bannerBGImage && <img src={bannerBGImage} alt={bannerAlt} className="banner-bg-image" />}
				<div className="banner-bg-gradient" aria-hidden="true" />
				<div className="container-xxl">
					<div className="row py-5 px-md-3 px-1 banner-content-wrapper">
						<div className={`col-12 col-md-10 col-lg-12 px-0`}>
							{description1 && (
								<div className="banner-heading banner-TM">
									{documentToReactComponents(description1, options)}
								</div>
							)}

							{description && (
								<div className="mb-4 banner-description w-md-50">
									{documentToReactComponents(description)}
								</div>
							)}

							{action?.slug && (
								<div className="d-flex ">
									<Link
										href={link?.url || "#"}
										className={`text-white bg-primary rounded-5  fw-semibold section-button app-btn app-btn-primary d-flex align-items-center`}
										aria-label={action.title ?? ""}
									>
										{action.title}
									</Link>
								</div>
							)}
						</div>
					</div>
				</div>
			</section>
		</div>
	);
};

export default Banner;
