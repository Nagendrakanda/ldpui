"use client";
import React, { useState, useEffect } from "react";
import { documentToReactComponents } from "@contentful/rich-text-react-renderer";
import "@/styles/VideoLayout.css";
import Image from "next/image";
import { getSafeImageSrc } from "@/utils/commonHelper";
import { UITexts } from "@/utils/constants";
import { VideoLayoutProps } from "@/types/videoLayout.types";

export default function VideoLayout({ data }: Readonly<VideoLayoutProps>) {
	const { subTitle, description, secondaryImage, actions } = data;

	const img = secondaryImage?.[0]?.fields?.file?.url;
	const videoUrl = actions?.[0]?.fields?.url;

	const [showModal, setShowModal] = useState(false);
	useEffect(() => {
		const handleEsc = (e: KeyboardEvent) => {
			if (e.key === "Escape") {
				setShowModal(false);
			}
		};
		if (showModal) {
			document.addEventListener("keydown", handleEsc);
		}
		return () => {
			document.removeEventListener("keydown", handleEsc);
		};
	}, [showModal]);

	useEffect(() => {
		if (showModal) {
			// lock background scroll
			document.body.style.overflow = "hidden";
		} else {
			// restore scroll
			document.body.style.overflow = "";
		}

		return () => {
			document.body.style.overflow = "";
		};
	}, [showModal]);

	return (
		<section className="container-xxl">
			<div className="mt-2 px-md-3 px-1 py-md-3">
				<div className="row align-items-start">
					<div className="col-12 col-lg-7">
						{/* Title */}
						<div className="responsive-heading mb-2 mb-md-1 mt-3 mt-md-4 text-primary">
							{subTitle && documentToReactComponents(subTitle)}
						</div>

						{/* Description */}
						<div className="mt-1 mt-lg-3 text-secondary lh-base min-text">
							{description && documentToReactComponents(description)}
						</div>
					</div>

					{/* Secondary Image */}
					<div className="col-lg-5">
						<div className="d-flex justify-content-center align-items-center video-image-container">
							{img && (
								<button
									type="button"
									tabIndex={0}
									onClick={() => setShowModal(true)}
									className="cursor-pointer video-box w-100"
									onKeyDown={(e) => {
										if (e.key === "Enter" || e.key === " ") {
											e.preventDefault();
											setShowModal(true);
										}
									}}
									aria-label={UITexts.playVideo}
								>
									<span className="video-image-wrapper">
										<Image
											src={getSafeImageSrc(img)}
											alt={secondaryImage[0]?.fields?.title}
											fill
											className="video-image"
										/>
									</span>
								</button>
							)}
						</div>
					</div>
				</div>
			</div>

			{/* Video Modal */}
			{showModal && (
				<dialog
					className="modal-overlay"
					aria-labelledby={UITexts.videoModalTitle}
					onCancel={() => setShowModal(false)}
				>
					<div className="modal-content position-relative w-100 bg-light border-3">
						{/* Modal Header */}
						<div className="modal-header d-flex justify-content-between align-items-center pb-3">
							<button
								type="button"
								className="btn-close"
								aria-label={UITexts.close}
								onClick={() => setShowModal(false)}
							/>
						</div>

						{/* Modal Body with video */}
						<div className="modal-body p-0">
							{videoUrl && (
								<div className="ratio ratio-16x9">
									<iframe
										src={videoUrl}
										title={UITexts.videoPlayer}
										allow={UITexts.allowAutoplay}
										allowFullScreen
									/>
								</div>
							)}
						</div>
					</div>
				</dialog>
			)}
		</section>
	);
}
