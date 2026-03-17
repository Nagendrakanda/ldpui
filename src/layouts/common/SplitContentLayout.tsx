//create account  for member

"use client";

import React, { useEffect, useState } from "react";
import { documentToReactComponents, Options } from "@contentful/rich-text-react-renderer";
import { BLOCKS, INLINES, Document } from "@contentful/rich-text-types";
import Image from "next/image";
import Link from "next/link";

import { getSafeImageSrc, getLinkTargetProps, isExternalLink } from "@/utils/commonHelper";

import { SIZE, UITexts } from "@/utils/constants";
import { ActionFields, Card, SplitContentLayoutProps } from "@/types/splitContent.types";
import "@/styles/RenderActionButton.css";
import "@/styles/SplitContentLayout.css";

const renderRichText = (richText: Document) => {
	let firstParagraphFound = false;

	const options: Options = {
		renderNode: {
			[BLOCKS.PARAGRAPH]: (_, children) => {
				if (React.Children.count(children) === 0) return null;

				const className = firstParagraphFound
					? "d-flex align-items-start mb-2"
					: "d-flex align-items-start mb-4";

				firstParagraphFound = true;

				return <div className={className}>{children}</div>;
			},

			[INLINES.EMBEDDED_ENTRY]: (node) => {
				const icon = node?.data?.target?.fields?.icon?.fields?.file?.url;
				if (!icon) return null;

				return (
					<Image
						src={getSafeImageSrc(icon)}
						alt={UITexts.icon}
						width={SIZE.twentyFour}
						height={SIZE.twentyFour}
						className="me-2 mb-2 mb-md-0"
					/>
				);
			},
		},
	};

	return documentToReactComponents(richText, options);
};

const SplitContentLayout: React.FC<SplitContentLayoutProps> = ({ data }) => {
	const { title, description, actions, cards, primaryImage } = data;

	const primaryImageFields = primaryImage?.[0]?.fields;
	const primaryImageUrl = primaryImageFields?.file?.url;
	const videoThumbnailAlt =
		primaryImageFields?.description?.trim() || primaryImageFields?.title?.trim() || title?.trim() || UITexts.image;
	const primaryAction: ActionFields | undefined = actions?.[0]?.fields;
	const videoAction: ActionFields | undefined = actions?.[1]?.fields;

	const card: Card | undefined = cards?.[0];
	const cardAction: ActionFields | undefined = card?.fields?.actions?.[0]?.fields;

	const [showModal, setShowModal] = useState(false);

	/* ESC key close for modal */
	useEffect(() => {
		const handleEsc = (e: KeyboardEvent) => {
			if (e.key === "Escape") {
				setShowModal(false);
			}
		};

		if (showModal) {
			document.addEventListener("keydown", handleEsc);
			document.body.style.overflow = "hidden";
	} else {
		document.body.style.overflow = "";
		}

		return () => {
			document.removeEventListener("keydown", handleEsc);
		};
	}, [showModal]);
	if (!data) return null;
	if (!data) return null;

	return (
		<section className="container-xxl mt-4 mt-lg-5">
			<div className="px-md-3">
				<div className="row align-items-start g-5 first-gap row-mobile">
					{/* LEFT CONTENT */}
					<div className="col-lg-7 d-flex flex-column gap-1">
						<h2 className={`text-h2 ${title ? "mb-2 mb-md-3" : ""}`}>{title}</h2>
						<div className="mb-3 text-body">{description && renderRichText(description)}</div>

						{primaryAction && (
							<div className="d-flex w-100 justify-content-center justify-content-md-start">
								<Link
									href={primaryAction.link?.[0]?.fields?.url || ""}
									{...getLinkTargetProps(isExternalLink(primaryAction.url))}
									className="app-btn app-btn--primary rounded-5 px-4 button-text login-btn"
								>
									{primaryAction.title}
								</Link>
							</div>
						)}
					</div>

					{/* RIGHT CONTENT */}
					<div className="col-lg-5 md-5 d-flex justify-content-center justify-content-lg-end">
						{/* IMAGE / VIDEO THUMBNAIL */}
						{primaryImageUrl && (
							<button
								tabIndex={0}
								aria-label={UITexts.playVideo}
								className="cursor-pointer border-0 p-0 rounded-4"
								onClick={() => setShowModal(true)}
								onKeyDown={(e) => {
									if (e.key === "Enter" || e.key === " ") {
										e.preventDefault();
										setShowModal(true);
									}
								}}
							>
								<Image
									src={getSafeImageSrc(primaryImageUrl)}
									alt={videoThumbnailAlt}
									width={SIZE.fiveHundred}
									height={SIZE.sixHundred}
									className="video-thumbnail rounded"
								/>
							</button>
						)}

						{/* CARD (when no image) */}
						{!primaryImageUrl && card && (
							<div className="layout-3-card mt-0 cardPadding rounded rounded-4 bg-secondary text-start d-flex flex-column flex-md-row flex-lg-column justify-content-between">
								<div>
									<p className="customh3 text-primary fw-semibold mb-2 right-box-heading">
										{card.fields.title}
									</p>

									<div className="min-text text-body cancel-margin">
										{documentToReactComponents(card.fields.subTitle)}
									</div>
								</div>

								{cardAction && (
									<div className="d-flex justify-content-center justify-content-lg-start">
										<Link
											href={cardAction.link?.[0]?.fields?.url || ""}
											{...getLinkTargetProps(isExternalLink(cardAction.url))}
											className="app-btn app-btn--primary rounded-5 px-5 py-3 mt-1 mt-md-0  button-text login-btn"
										>
											{cardAction.title}
										</Link>
									</div>
								)}
							</div>
						)}
					</div>
				</div>
			</div>

			{/* VIDEO MODAL */}
			{showModal && (
				<>
					{/* Backdrop */}
					<div className="modal-backdrop fade show"></div>

					{/* Modal */}
					<dialog
						open
						className="modal fade show d-block dialog"
						aria-modal="true"
						onCancel={() => setShowModal(false)}
					>
						<div className="modal-dialog modal-dialog-centered modal-lg justify-content-center">
							<div className="modal-content pt-0">
								{/* Header */}
								<div className="modal-header">
									<button
										type="button"
										className="btn-close"
										aria-label={UITexts.close}
										onClick={() => setShowModal(false)}
									/>
								</div>

								{/* Body */}
								<div className="modal-body p-0">
									{videoAction?.files?.fields?.file?.url && (
										<div className="ratio ratio-16x9">
											<video
												src={getSafeImageSrc(videoAction.files?.fields?.file?.url)}
												controls
												playsInline
												preload={UITexts.metadata}
												controlsList={UITexts.nodownload}
											>
												<track kind="captions" srcLang="en" label={UITexts.english} default />
											</video>
										</div>
									)}
								</div>
							</div>
						</div>
					</dialog>
				</>
			)}
		</section>
	);
};

export default SplitContentLayout;
