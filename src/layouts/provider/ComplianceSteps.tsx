"use client";

import React, { FC, useState } from "react";
import { documentToReactComponents, Options } from "@contentful/rich-text-react-renderer";
import { INLINES, BLOCKS, Node, Block, Document as ContentfulDocument } from "@contentful/rich-text-types";
import Link from "next/link";
import Image from "next/image";
import { SIZE, UITexts } from "@/utils/constants";
import { getLinkTarget, getLinkTargetExternal, getSafeImageSrc, isExternalLink } from "@/utils/commonHelper";
import { Accordion, CardContent, Action, Icon, ComplianceStepProps } from "@/types/complianceSteps.types";
import CommonFormCard from "@/components/CommonPdfCard";
import "@/styles/FaqLayout.css";
import "@/styles/ContentWithActionCards.css";
import "@/styles/AccordiansAndCards.css";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faChevronRight } from "@fortawesome/free-solid-svg-icons";
import { getPdfUrl } from "@/utils/getPdfUrl";

const isPdfFile = (fileName?: string) => fileName?.toLowerCase().endsWith(".pdf");

const options = {
	renderText: (text: string) => {
		const counts = new Map<string, number>();
		return text.split("\n").reduce((children: React.ReactNode[], segment, index) => {
			const currentCount = counts.get(segment) ?? 0;
			counts.set(segment, currentCount + 1);
			const key = `${segment}-${currentCount}`;
			return [...children, index > 0 && <br key={`br-${key}`} />, segment];
		}, []);
	},
	renderNode: {
		[BLOCKS.HEADING_2]: (_node: Node, children: React.ReactNode) => <p className="customh2">{children}</p>,
		[BLOCKS.HEADING_3]: (_node: Node, children: React.ReactNode) => <p className="customh3">{children}</p>,
		[BLOCKS.HEADING_4]: (_node: Node, children: React.ReactNode) => <p className="customh4">{children}</p>,
		[INLINES.HYPERLINK]: (node: Node, children: React.ReactNode) => {
			const url = node.data.uri;
			const isExternal = isExternalLink(url);

			return (
				<Link
					href={url}
					rel={isExternal ? UITexts.noopenerNoreferrer : undefined}
					className={` app-btn app-btn--outline rounded-5 d-inline-block align-items-center justify-content-center submit-online-btn text-decoration-none `}
				>
					{children}
				</Link>
			);
		},

		[UITexts.embeddedEntryInline]: (node: Node) => {
			const fields = node.data.target?.fields;
			if (!fields) return null;

			const icon = fields?.icon?.fields?.file?.url;
			const title = fields?.title;
			const link = fields?.url || fields?.slug;
			const isExternal = !fields?.isInternal;

			return (
				<Link
					href={link}
					target={getLinkTargetExternal(isExternal)}
					className="d-inline-flex align-items-center text-decoration-underline text-primary second-gap"
				>
					{icon && (
						<Image
							src={icon}
							width={SIZE.twenty}
							height={SIZE.twenty}
							className="me-1 align-items-center"
							alt={title ?? UITexts.image}
						/>
					)}
					{title}
				</Link>
			);
		},
	},
};

const step2PdfOptions: Options = {
	renderText: (text: string) => {
		const counts = new Map<string, number>();
		return text.split("\n").reduce((children: React.ReactNode[], segment, index) => {
			const currentCount = counts.get(segment) ?? 0;
			counts.set(segment, currentCount + 1);
			const key = `${segment}-${currentCount}`;
			return [...children, index > 0 && <br key={`br-${key}`} />, segment];
		}, []);
	},
	renderNode: {
		[BLOCKS.HEADING_2]: (_node: Node, children: React.ReactNode) => <p className="customh2">{children}</p>,
		[BLOCKS.HEADING_3]: (_node: Node, children: React.ReactNode) => <p className="customh3">{children}</p>,
		[BLOCKS.HEADING_4]: (_node: Node, children: React.ReactNode) => <p className="customh4">{children}</p>,
		[BLOCKS.HEADING_5]: (_node: Node, children: React.ReactNode) => <p className="customh5">{children}</p>,
		[BLOCKS.PARAGRAPH]: (node: Node, children: React.ReactNode) => {
			const paragraphNode = node as Block;
			const content = paragraphNode.content ?? [];
			const hasInlineEmbedded = content.some((child: Node) => child.nodeType === UITexts.embeddedEntryInline);
			const hasNonWhitespaceText = content.some(
				(child: Node) => child.nodeType === "text" && (child as { value?: string }).value?.trim(),
			);

			if (hasInlineEmbedded && !hasNonWhitespaceText) {
				const linkEntryNode = content.find((child: Node) => {
					if (child.nodeType !== UITexts.embeddedEntryInline) return false;
					const contentType = (
						child as {
							data?: { target?: { sys?: { contentType?: { sys?: { id?: string } } } } };
						}
					).data?.target?.sys?.contentType?.sys?.id;
					return contentType === "link";
				});

				const linkFields = (linkEntryNode as { data?: { target?: { fields?: Record<string, unknown> } } })?.data
					?.target?.fields as
					| {
							title?: string;
							url?: string;
							slug?: string;
							isInternal?: boolean;
							files?: { fields?: { file?: { fileName?: string; url?: string } } };
					  }
					| undefined;

				const file = linkFields?.files?.fields?.file;
				const fileName = file?.fileName;
				const fileUrl = file?.url;
				const url = linkFields?.url || linkFields?.slug;
				const title = linkFields?.title;
				const isInternal = linkFields?.isInternal ?? false;
				let link = getSafeImageSrc(url);
				if (fileUrl) {
					link = isPdfFile(fileName) ? getPdfUrl(fileName) : getSafeImageSrc(fileUrl);
				}

				if (link && title) {
					return (
						<Link
							href={link}
							target={getLinkTarget(isInternal)}
							rel={isInternal ? "" : UITexts.noopenerNoreferrer}
							className="compliance-pdf-card compliance-pdf-link text-primary d-inline-flex align-items-center gap-2"
						>
							{content.map((child: Node, index: number) => {
								if (child.nodeType !== UITexts.embeddedEntryInline) return null;
								const entryFields = (
									child as {
										data?: {
											target?: {
												fields?: Record<string, unknown>;
												sys?: { contentType?: { sys?: { id?: string } } };
											};
										};
									}
								).data?.target?.fields as
									| {
											title?: string;
											icon?: { fields?: { file?: { url?: string }; title?: string } };
											slug?: string;
									  }
									| undefined;

								const entryContentType = (
									child as {
										data?: { target?: { sys?: { contentType?: { sys?: { id?: string } } } } };
									}
								).data?.target?.sys?.contentType?.sys?.id;

								if (entryContentType === "iconText") {
									const imageUrl = entryFields?.icon?.fields?.file?.url;
									if (!imageUrl) return null;
									const iconSlug =
										entryFields?.slug?.toLowerCase() ||
										entryFields?.icon?.fields?.title?.toLowerCase() ||
										"";
									const iconSize = iconSlug.includes("pdf") ? SIZE.thirtySix : SIZE.twentyFour;

									return (
										<Image
											key={`image-${imageUrl}-${index}`}
											src={getSafeImageSrc(imageUrl)}
											alt={entryFields?.icon?.fields?.title || ""}
											width={iconSize}
											height={iconSize}
										/>
									);
								}

								if (entryContentType === "link") {
									return <span key={`${title}`}>{title}</span>;
								}

								return null;
							})}
						</Link>
					);
				}

				return <div className="compliance-pdf-card">{children}</div>;
			}

			return <p>{children}</p>;
		},
		[INLINES.HYPERLINK]: (node: Node, children: React.ReactNode) => {
			const url = node.data.uri;

			return (
				<a href={url} target="_self" rel={UITexts.noopenerNoreferrer} className="richtext-link min-text">
					{children}
				</a>
			);
		},
		[INLINES.EMBEDDED_ENTRY]: (node: Node) => {
			const fields = node.data.target?.fields;
			if (!fields) return null;

			const imageUrl = fields?.icon?.fields?.file?.url;
			const iconSlug = fields?.slug?.toLowerCase() || fields?.icon?.fields?.title?.toLowerCase() || "";
			const iconSize = iconSlug.includes("pdf") ? SIZE.thirtySix : SIZE.twentyFour;
			const contentType = node?.data?.target?.sys?.contentType?.sys?.id;

			if (contentType === "iconText") {
				if (!imageUrl) return null;
				return (
					<Image
						src={getSafeImageSrc(imageUrl)}
						alt={fields?.icon?.fields?.title || ""}
						width={iconSize}
						height={iconSize}
					/>
				);
			}

			const fileName = fields?.files?.fields?.file?.fileName;
			const fileUrl = fields?.files?.fields?.file?.url;
			const link = fields?.url || fields?.slug || (fileName ? getPdfUrl(fileName) : fileUrl);
			const title = fields?.title;
			const isExternal = !fields?.isInternal;
			if (!link || !title) return null;

			return (
				<Link
					href={link}
					target={getLinkTargetExternal(isExternal)}
					rel={isExternal ? UITexts.noopenerNoreferrer : undefined}
					className="compliance-pdf-link text-primary d-inline-flex align-items-center gap-2"
				>
					{imageUrl && (
						<Image
							src={getSafeImageSrc(imageUrl)}
							alt={fields?.icon?.fields?.title || ""}
							width={iconSize}
							height={iconSize}
						/>
					)}
					<span>{title}</span>
				</Link>
			);
		},
		[BLOCKS.EMBEDDED_ENTRY]: (node: Node) => {
			const fields = node.data.target?.fields;
			if (!fields) return null;

			const imageUrl = fields?.icon?.fields?.file?.url;
			const iconSlug = fields?.slug?.toLowerCase() || fields?.icon?.fields?.title?.toLowerCase() || "";
			const iconSize = iconSlug.includes("pdf") ? SIZE.thirtySix : SIZE.twentyFour;

			const actionFields = fields?.link?.[0]?.fields ?? {};
			const file = actionFields?.files?.fields?.file;
			const fileName = file?.fileName;
			const fileUrl = file?.url;
			const url = actionFields?.url || fields?.url || fields?.slug;
			const title = fields?.title;
			const isInternal = actionFields?.isInternal ?? fields?.isInternal ?? false;
			let link = getSafeImageSrc(url);
			if (fileUrl) {
				link = isPdfFile(fileName) ? getPdfUrl(fileName) : getSafeImageSrc(fileUrl);
			}
			if (!link || !title) return null;

			return (
				<div className="mt-20 mb-20">
					<Link
						href={link}
						target={getLinkTarget(isInternal)}
						rel={isInternal ? "" : UITexts.noopenerNoreferrer}
						className={` app-btn app-btn--outline rounded-5 d-inline-flex align-items-center justify-content-center gap-2 submit-online-btn `}
					>
						{imageUrl && (
							<Image
								src={getSafeImageSrc(imageUrl)}
								alt={fields?.icon?.fields?.title || ""}
								width={iconSize}
								height={iconSize}
							/>
						)}
						<span>{title}</span>
					</Link>
				</div>
			);
		},
	},
};

const ComplianceSteps: FC<ComplianceStepProps> = ({ data }) => {
	const [expandedIds, setExpandedIds] = useState<string[]>([]);
	const toggleAccordion = (id: string) => {
		setExpandedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
	};

	if (!data) {
		return null;
	}

	const sectionsArray = data.sections || [];
	const stepOne = sectionsArray?.[0]?.fields;
	const stepTwo = sectionsArray?.[1]?.fields;
	const stepThree = sectionsArray?.[2]?.fields;
	const hyperlinkRenderer = (node: Node, children: React.ReactNode) => (
		<a href={node.data.uri} className="min-text link-element text-body">
			{children}
		</a>
	);

	const renderCardSubtitle = (subTitle: ContentfulDocument) => {
		const customOptions: Options = {
			...options,
			renderNode: {
				...options?.renderNode,
				[BLOCKS.HEADING_2]: (_node: Node, children: React.ReactNode) => <p className="customh2">{children}</p>,
				[BLOCKS.HEADING_3]: (_node: Node, children: React.ReactNode) => <p className="customh3">{children}</p>,
				[BLOCKS.HEADING_4]: (_node: Node, children: React.ReactNode) => <p className="customh4">{children}</p>,
				[BLOCKS.HEADING_5]: (_node: Node, children: React.ReactNode) => <p className="customh5">{children}</p>,
				[INLINES.HYPERLINK]: hyperlinkRenderer,
			},
		};

		return (
			<div className="text-body second-gap  contact-data">
				{documentToReactComponents(subTitle, customOptions)}
			</div>
		);
	};

	const getLocalIconUrl = (icon?: Icon): string => {
		return icon?.fields?.icon?.fields?.file?.url || icon?.fields?.file?.url || "";
	};

	const getIconUrl = (action: Action, index = 0) => {
		const iconObj = action?.fields?.icons?.[index] || action?.fields?.icon;
		const url = iconObj?.fields?.icon?.fields?.file?.url || iconObj?.fields?.file?.url;
		return getSafeImageSrc(url);
	};

	const plusIconSrc = getSafeImageSrc(stepOne?.icons?.[0]?.fields?.icon?.fields?.file?.url);

	const minusIconSrc = getSafeImageSrc(stepOne?.icons?.[1]?.fields?.icon?.fields?.file?.url);

	return (
		<section className="container-xxl">
			<div className="px-md-3 px-1 bottom-styles">
				{/* STEP ONE */}
				<div className="first-gap">
					<h2 className="second-gap text-primary fw-semibold text-h2 compliance-step-title-top-gap">
						{stepOne?.title}
					</h2>
					{stepOne?.subTitle && (
						<div className="gap-for-content text-body lh-sm min-text">
							{documentToReactComponents(stepOne.subTitle, options)}
						</div>
					)}

					{/* CUSTOM ACCORDION */}
					<div>
						{stepOne?.accordians?.map((sub: Accordion, index: number) => {
							const f = sub.fields;
							const id = `${f.slug}-${index}`;
							const isOpen = expandedIds.includes(id);

							return (
								<div
									key={id}
									className={`mb-3 faq-box faq-section w-100 text-start ${
										isOpen ? "bg-faq-open" : ""
									}`}
								>
									{/* HEADER */}
									<button
										type="button"
										className="btn w-100 text-start d-flex justify-content-between align-items-center border-0 shadow-none p-3"
										onClick={() => toggleAccordion(id)}
										aria-expanded={isOpen}
										aria-controls={`panel-${id}`}
									>
										<span className="first-card-title fw-semibold min-text">{f.title}</span>
										<span className="plus" aria-hidden="true">
											{isOpen
												? minusIconSrc && (
														<Image
															src={minusIconSrc}
															alt={UITexts.collapse}
															width={SIZE.twentyFive}
															height={SIZE.twentyFive}
														/>
													)
												: plusIconSrc && (
														<Image
															src={plusIconSrc}
															alt={UITexts.expand}
															width={SIZE.twentyFive}
															height={SIZE.twentyFive}
														/>
													)}
										</span>
									</button>

									{/* BODY */}
									{isOpen && (
										<section
											id={`${UITexts.panel}-${id}`}
											aria-labelledby={`${UITexts.controlLabel}-${id}`}
											className="p-3"
										>
											{/* CARD CONTENT */}
											{f.cardContent?.map((card: CardContent, idx2: number) => (
												<div key={`${f.cardContent?.length}-${idx2}`}>
													<p className="fw-semibold min-text mb-3 acc-state-title">
														{card.fields.title}
													</p>

													{card.fields.actions?.map((a: Action, j: number) => {
														const iconLeft = getIconUrl(a, 0);
														const iconRight = getIconUrl(a, 1);

														const url = a?.files?.fields?.file?.url || a?.fields?.url;
														const fileName = a?.fields?.files?.fields?.file?.fileName;

														return (
															<div
																key={`${a.fields.title}-${j}`}
																className="d-flex align-items-center gap-2 mb-2"
															>
																{iconLeft && (
																	<Image
																		src={iconLeft}
																		width={SIZE.thirtySix}
																		height={SIZE.thirtySix}
																		className="me-2"
																		alt={UITexts.icon}
																	/>
																)}
																<Link
																	href={
																		fileName
																			? getPdfUrl(fileName)
																			: getSafeImageSrc(url)
																	}
																	target={getLinkTarget(a.fields.isInternal)}
																	className="text-decoration-underline first-card-title compliance-links fw-semibold min-text"
																>
																	{a.fields.title}
																</Link>
																{iconRight && (
																	<Image
																		src={iconRight}
																		width={SIZE.twentyFive}
																		height={SIZE.twentyFive}
																		alt={UITexts.icon}
																	/>
																)}
															</div>
														);
													})}
													{idx2 !== (f.cardContent?.length ?? 0) - 1 && (
														<hr className="second-gap border-secondary" />
													)}
												</div>
											))}

											{/* STANDALONE ACTIONS*/}
											{f.actions?.map((a: Action, j: number) => {
												const iconLeft = getIconUrl(a, 0);
												const iconRight = getIconUrl(a, 1);

												const url = a?.files?.fields?.file?.url || a?.fields?.url;
												const fileName = a?.fields?.files?.fields?.file?.fileName;

												return (
													<div key={`${a.fields.title}-${j}`}>
														<div className="d-flex align-items-center gap-2 mb-2">
															{iconLeft && (
																<Image
																	src={iconLeft}
																	width={SIZE.thirtySix}
																	height={SIZE.thirtySix}
																	className="me-2"
																	alt={UITexts.icon}
																/>
															)}
															<Link
																href={
																	fileName
																		? getPdfUrl(fileName)
																		: getSafeImageSrc(url)
																}
																target={getLinkTarget(a.fields.isInternal)}
																className="text-decoration-underline first-card-title compliance-links fw-semibold"
															>
																{a.fields.title}
															</Link>
															{iconRight && (
																<Image
																	src={iconRight}
																	width={SIZE.twentyFive}
																	height={SIZE.twentyFive}
																	alt={UITexts.icon}
																/>
															)}
														</div>
														{j !== (f.actions?.length ?? 0) - 1 && (
															<hr className="second-gap border-secondary" />
														)}
													</div>
												);
											})}
										</section>
									)}
								</div>
							);
						})}
					</div>
				</div>

				{/*step-2 */}
				<div className="">
					<p className="customh2 text-primary fw-semibold second-gap text-h2">{stepTwo?.title}</p>

					{stepTwo?.subTitle && (
						<div className="text-primary">
							{documentToReactComponents(stepTwo.subTitle, step2PdfOptions)}
						</div>
					)}
					{/* STEP 2 CARDS */}
					<div>
						{stepTwo?.sections?.map((section) => {
							const sectionSubTitle = section.fields?.subTitle;
							const sectionCards = section.fields?.cards ?? [];
							const sectionKey = section?.fields?.slug || section?.fields?.title || "step2-section";

							return (
								<div key={sectionKey}>
									{sectionSubTitle && (
										<div className="step-rich-content">
											{documentToReactComponents(sectionSubTitle, step2PdfOptions)}
										</div>
									)}

									{sectionCards.map((card: CardContent, index: number) => {
										const { title, actions, icons, content, subTitle } = card.fields;
										const action = actions?.[0];
										const href =
											action?.fields?.files?.fields?.file?.url ||
											action?.fields?.url ||
											action?.fields?.slug ||
											"";
										const isInternal = action?.fields?.isInternal;

										const isFirstCard = index === 0;
										const isSecondCard = index === 1;

										return (
											<div key={`${action?.fields?.title}-${index}`} className="">
												{/* FIRST CARD) */}
												{isFirstCard && (
													<>
														<p className="customh6 step-2-subtitle fw-semibold text-primary">
															{title}
														</p>
														<Link
															href={href}
															target={getLinkTarget(isInternal)}
															className="text-decoration-none d-block mb-4 step-2-card"
														>
															<div className="border border-2 rounded p-3 bg-white  d-flex align-items-center ">
																<span className=" text-primary step-2-card text-decoration-underline">
																	{action?.fields?.title}
																</span>

																<FontAwesomeIcon
																	icon={faChevronRight}
																	className="ms-2 text-primary"
																	aria-hidden="true"
																/>
															</div>
														</Link>
													</>
												)}

												{/* SECOND CARD */}
												{isSecondCard && (
													<>
														<hr className="second-gap text-secondary"></hr>
														<p className="customh5 second-gap accordion-title fw-semibold">
															{title}
														</p>
														{subTitle && renderCardSubtitle(subTitle)}
														<div className="second-gap">
															<CommonFormCard
																title={action?.fields?.title}
																url={`/resources/documents/${action?.fields?.files?.fields?.file?.fileName}`}
																leftIcon={getLocalIconUrl(icons?.[0])}
																rightIcon={getLocalIconUrl(icons?.[1])}
															/>
														</div>

														{content && (
															<div className="text-body fw-semibold icon-card-title">
																{documentToReactComponents(content, step2PdfOptions)}
															</div>
														)}

														{stepTwo?.description && (
															<div className=" text-body fw-semibold">
																{documentToReactComponents(
																	stepTwo.description,
																	step2PdfOptions,
																)}
															</div>
														)}
													</>
												)}
											</div>
										);
									})}
								</div>
							);
						})}
					</div>

					{/* STEP 2 CARDS */}
					<div className="row">
						{stepTwo?.cards?.map((card: CardContent, index: number) => {
							const icon = card.fields.icons?.[0]?.fields?.icon?.fields?.file?.url;

							return (
								<div key={`${card.fields.title}-${index}`}>
									<div className="d-flex second-gap">
										{/* LEFT ICON */}
										{icon && (
											<Image
												src={icon}
												alt={card.fields.title ?? ""}
												className="me-3 align-middle align-items-center"
												width={SIZE.thirtySix}
												height={SIZE.thirtySix}
											/>
										)}

										{/* RIGHT CONTENT */}
										<div>{card.fields.subTitle && renderCardSubtitle(card.fields.subTitle)}</div>
									</div>
								</div>
							);
						})}
					</div>
				</div>

				{/* step-3 */}
				<div className="first-gap">
					<p className="customh2 second-gap text-primary text-h2 fw-semibold">{stepThree?.title}</p>

					{stepThree?.subTitle && (
						<div className="gap-for-content text-body lh-sm">
							{documentToReactComponents(stepThree.subTitle, options)}
						</div>
					)}
				</div>
			</div>
		</section>
	);
};
export default ComplianceSteps;
