import React from "react";
import { documentToReactComponents, Options } from "@contentful/rich-text-react-renderer";
import Link from "next/link";
import "@/styles/DownloadApp.css";
import { DownloadAppProps } from "@/types/types";
import Image from "next/image";
import { getLinkTargetProps, getSafeImageSrc } from "@/utils/commonHelper";
import { UITexts, SIZE } from "@/utils/constants";

const richTextOptions: Options = {
	renderText: (text: string) => {
		const counts = new Map<string, number>();
		return text.split("\n").reduce((children: React.ReactNode[], segment, index) => {
			const currentCount = counts.get(segment) ?? 0;
			counts.set(segment, currentCount + 1);
			const key = `${segment}-${currentCount}`;
			return [...children, index > 0 && <br key={`br-${key}`} />, segment];
		}, []);
	},
};

const DownloadApp: React.FC<DownloadAppProps> = ({ data }) => {
	if (!data) return null;

	const mobileImage = getSafeImageSrc(data.primaryImage?.[0]?.fields?.file?.url);
	const backgroundColor = data?.sectionBackgroundColor?.match(/#[0-9a-fA-F]{3,8}/)?.[0] ?? "white";

	return (
		<>
			<section
				className="h-100 w-100 download-app-section overflow-hidden d-flex justify-content-center align-items-center"
				aria-labelledby={UITexts.downloadAppHeading}
				style={{ backgroundColor }}
			>
				<div className="row h-100 w-100 justify-content-md-center container-xxl mt-md-5 mt-3 download-app-row">
					{/* Left: Mobile Image */}
					<div className="col-12 col-lg-5 order-2 order-lg-1 download-app-mobile-wrapper d-flex justify-content-center">
						<div className="mobile-image-container position-relative">
							{mobileImage && (
								<Image
									src={mobileImage}
									alt={UITexts.mobileApp}
									fill
									className="download-app-full-image"
								/>
							)}
						</div>
					</div>

					{/* Right: Content */}
					<div className="col-12 col-lg-7 order-1 order-lg-2 d-flex p-0 mb-4">
						<div className="d-flex flex-column justify-content-center align-items-md-center download-app-content w-100">
							<h2 className="download-app-title text-primary text-center mb-3 fw-semibold">
								{data?.title}
							</h2>
							<div className="text-center text-body download-app-description">
								{data?.subTitle && documentToReactComponents(data?.subTitle)}
							</div>
							<div className="d-flex  justify-content-center download-app-buttons">
								{data.subImages?.map((img, index) => {
									const imageSrc = getSafeImageSrc(img?.fields?.file?.url);
									const link = data.actions?.[index]?.fields?.link?.[0]?.fields?.url ?? "#";

									if (!imageSrc) return null;

									return (
										<Link
											key={img.fields.file.url}
											href={link}
											{...getLinkTargetProps(false)}
											className="download-app-btn"
											aria-label={`${
												index === 0 ? UITexts.downloadAppStore : UITexts.downloadGooglePlayStore
											}`}
										>
											<Image
												src={imageSrc}
												alt={
													index === 0
														? UITexts.downloadAppStore
														: UITexts.downloadGooglePlayStore
												}
												width={SIZE.oneHundredAndSeventy}
												height={SIZE.sixtyFour}
												className="img-fluid"
											/>
										</Link>
									);
								})}
							</div>
						</div>
					</div>
				</div>
			</section>
			{data?.description && (
				<div className="container-xxl  text-center download-app-description">
					{documentToReactComponents(data.description, richTextOptions)}
				</div>
			)}
		</>
	);
};

export default DownloadApp;
