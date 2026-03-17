"use client";

import { cloneElement, isValidElement, useState } from "react";
import Image from "next/image";
import { documentToReactComponents } from "@contentful/rich-text-react-renderer";
import { INLINES, BLOCKS, Node } from "@contentful/rich-text-types";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faPlus, faMinus } from "@fortawesome/free-solid-svg-icons";
import type { Options } from "@contentful/rich-text-react-renderer";
import { SIZE, UITexts } from "@/utils/constants";
import "@/styles/ContentLayout.css";
import type { ContentLayoutData, EmbeddedInlineEntryFields, AccordionItem } from "@/types/contentLayout.types";
import Link from "next/link";
import { getLinkTargetProps, getSafeImageSrc, isPdfUrl } from "@/utils/commonHelper";
import { getPdfUrl } from "@/utils/getPdfUrl";

const inlineEntryCardClass =
	"compliance-pdf-card compliance-pdf-link text-primary d-inline-flex align-items-center gap-2";

const options: Options = {
	renderNode: {
		[BLOCKS.TABLE_CELL]: (node, children) => {
			const getStableNodeKey = (value: React.ReactNode): string => {
				if (isValidElement<{ children?: React.ReactNode }>(value) && value.key != null) {
					return String(value.key);
				}
				if (typeof value === "string" || typeof value === "number") {
					return String(value);
				}
				return JSON.stringify(value) || "node";
			};

			const hasHeadingChild = (value: React.ReactNode): boolean => {
				if (Array.isArray(value)) return value.some((item) => hasHeadingChild(item));
				if (!isValidElement<{ children?: React.ReactNode }>(value)) return false;

				const elementType = typeof value.type === "string" ? value.type.toLowerCase() : "";
				if (elementType === "h5") return true;

				return hasHeadingChild(value.props?.children);
			};

			const replaceBoldWithH5 = (value: React.ReactNode): React.ReactNode => {
				if (Array.isArray(value)) {
					return value.map((item) => {
						const transformedItem = replaceBoldWithH5(item);
						if (isValidElement(transformedItem) && transformedItem.key == null) {
							return cloneElement(transformedItem, {
								key: getStableNodeKey(item),
							});
						}
						return transformedItem;
					});
				}
				if (!isValidElement<{ children?: React.ReactNode }>(value)) return value;

				const elementType = typeof value.type === "string" ? value.type.toLowerCase() : "";
				const transformedChildren = replaceBoldWithH5(value.props?.children);

        if (elementType === "b" || elementType === "strong") {
          return <p className="customh5">{transformedChildren}</p>;
        }
        if (elementType === "p" && hasHeadingChild(transformedChildren)) {
          return <>{transformedChildren}</>;
        }

				return cloneElement(value, undefined, transformedChildren);
			};

			return <td>{replaceBoldWithH5(children)}</td>;
		},
		[BLOCKS.TABLE]: (node, children) => (
			<div className="table-wrapper">
				<table>
					<tbody>{children}</tbody>
				</table>
			</div>
		),
		[INLINES.ENTRY_HYPERLINK]: (node, children) => {
			const entryFields = node.data.target?.fields as
				| {
						title?: string;
						url?: string;
						slug?: string;
						isInternal?: boolean;
						files?: { fields?: { file?: { fileName?: string; url?: string } } };
				  }
				| undefined;

			const file = entryFields?.files?.fields?.file;
			const fileName = file?.fileName;
			const fileUrl = file?.url;
			const fallbackUrl = entryFields?.url || entryFields?.slug;
			const link = fileName?.toLowerCase().endsWith(".pdf")
				? getPdfUrl(fileName)
				: getSafeImageSrc(fileUrl || fallbackUrl);

			if (!link) return null;

			const linkText =
				typeof children === "string"
					? children
					: Array.isArray(children)
						? children.join("")
						: entryFields?.title || "";

			const isInternal = entryFields?.isInternal ?? !/^https?:\/\//.test(link);

			return (
				<Link
					href={link}
					{...getLinkTargetProps(isInternal)}
					className="text-primary text-decoration-underline guidelines-link"
				>
					{linkText}
				</Link>
			);
		},
		[INLINES.HYPERLINK]: (node, children) => {
			const url = node.data.uri as string;

			const title =
				typeof children === "string"
					? children
					: (() => {
							if (Array.isArray(children)) {
								return children.join("");
							}
							return "";
						})();

			const isPdf = isPdfUrl(url);
			const isExternal = /^https?:\/\//.test(url);

			return (
				<Link
					href={url}
					target={url.startsWith("https") ? "_blank" : "_self"}
					rel={isExternal || isPdf ? UITexts.noopenerNoreferrer : undefined}
					className="text-primary text-decoration-underline guidelines-link"
				>
					{title}
				</Link>
			);
		},
		[BLOCKS.HEADING_4]: (_node, children) => <p className="customh4">{children}</p>,
		[BLOCKS.PARAGRAPH]: (node, children) => {
			const paragraphNode = node as {
				content?: Array<{
					nodeType?: string;
					value?: string;
					data?: {
						target?: {
							fields?: Record<string, unknown>;
							sys?: { contentType?: { sys?: { id?: string } } };
						};
					};
				}>;
			};
			const content = paragraphNode.content ?? [];
			const hasInlineEmbedded = content.some((child) => child.nodeType === INLINES.EMBEDDED_ENTRY);
			const hasNonWhitespaceText = content.some((child) => child.nodeType === "text" && child.value?.trim());

			if (hasInlineEmbedded && !hasNonWhitespaceText) {
				const linkEntryNode = content.find((child) => {
					if (child.nodeType !== INLINES.EMBEDDED_ENTRY) return false;
					const contentType = child.data?.target?.sys?.contentType?.sys?.id;
					return contentType === "link";
				});

				const linkFields = linkEntryNode?.data?.target?.fields as
					| {
							title?: string;
							url?: string;
							slug?: string;
							isInternal?: boolean;
							files?: {
								fields?: { file?: { fileName?: string; url?: string } };
							};
					  }
					| undefined;

				const file = linkFields?.files?.fields?.file;
				const fileName = file?.fileName;
				const fileUrl = file?.url;
				const url = linkFields?.url || linkFields?.slug;
				const title = linkFields?.title;
				let link = getSafeImageSrc(url);
				if (fileUrl) {
					link = fileName?.toLowerCase().endsWith(".pdf") ? getPdfUrl(fileName) : getSafeImageSrc(fileUrl);
				}

				if (link && title && fileName?.toLowerCase().endsWith(".pdf")) {
					return (
						<Link
							href={link}
							{...getLinkTargetProps(linkFields?.isInternal)}
							className="compliance-pdf-card compliance-pdf-link text-primary d-inline-flex align-items-center gap-2"
						>
							{content.map((child, index) => {
								if (child.nodeType !== INLINES.EMBEDDED_ENTRY) return null;
								const entryFields = child.data?.target?.fields as
									| {
											title?: string;
											icon?: {
												fields?: { file?: { url?: string }; title?: string };
											};
											slug?: string;
									  }
									| undefined;
								const entryContentType = child.data?.target?.sys?.contentType?.sys?.id;

								if (entryContentType === "iconText") {
									const imageUrl = entryFields?.icon?.fields?.file?.url;
									if (!imageUrl) {
										return entryFields?.title ? (
											<span key={`text-${entryFields.title}-${index}`}>{entryFields.title}</span>
										) : null;
									}
									const iconSlug =
										entryFields?.slug?.toLowerCase() ||
										entryFields?.icon?.fields?.title?.toLowerCase() ||
										"";
									const iconSize = iconSlug.includes("pdf") ? SIZE.thirtySix : SIZE.twentyFour;

									return (
										<Image
											key={`image-${imageUrl}-${entryFields?.slug ?? entryFields?.title ?? "icon"}`}
											src={getSafeImageSrc(imageUrl)}
											alt={entryFields?.icon?.fields?.title || ""}
											width={iconSize}
											height={iconSize}
										/>
									);
								}

								if (entryContentType === "link") {
									return <span key={`${title}-${index}`}>{title}</span>;
								}

								return null;
							})}
						</Link>
					);
				}
			}

			return <p>{children}</p>;
		},

		[INLINES.EMBEDDED_ENTRY]: (node: Node) => {
			const fields = node.data.target?.fields as EmbeddedInlineEntryFields;
			if (!fields) return null;

			const iconUrl = fields.icon?.fields?.file?.url;
			const contentType = node?.data?.target?.sys?.contentType?.sys?.id;

			if (contentType === "iconText") {
				if (iconUrl) {
					return (
						<span className="rich-inline-icon me-1">
							<Image src={getSafeImageSrc(iconUrl)} alt="" width={SIZE.twenty} height={SIZE.twenty} />
						</span>
					);
				}

				const fallbackHref = getSafeImageSrc(fields?.url || fields?.slug);
				if (fallbackHref && fields?.title) {
					return (
						<Link
							href={fallbackHref}
							{...getLinkTargetProps(fields?.isInternal)}
							className={inlineEntryCardClass}
						>
							<span>{fields.title}</span>
						</Link>
					);
				}

				return fields?.title ? (
					<span className={inlineEntryCardClass}>
						<span>{fields.title}</span>
					</span>
				) : null;
			}

			if (contentType === "link") {
				const file = (
					fields as {
						files?: { fields?: { file?: { fileName?: string; url?: string } } };
					}
				)?.files?.fields?.file;
				const fileName = file?.fileName;
				const fileUrl = file?.url;
				let link = getSafeImageSrc(fields?.url || fields?.slug);
				if (fileName) {
					link = fileName.toLowerCase().endsWith(".pdf") ? getPdfUrl(fileName) : getSafeImageSrc(fileUrl);
				}
				const title = fields?.title;

				if (!link || !title) return null;

				return (
					<Link
						href={link}
						{...getLinkTargetProps(fields?.isInternal)}
						className="compliance-pdf-card compliance-pdf-link text-primary d-inline-flex align-items-center gap-2"
					>
						{iconUrl && (
							<Image
								src={getSafeImageSrc(iconUrl)}
								alt=""
								width={SIZE.thirtySix}
								height={SIZE.thirtySix}
							/>
						)}
						<span>{title}</span>
					</Link>
				);
			}

			return (
				<span className="rich-inline-icon me-1">
					{iconUrl && (
						<Image src={getSafeImageSrc(iconUrl)} alt="" width={SIZE.twenty} height={SIZE.twenty} />
					)}
					{fields.url && fields.title && (
						<Link
							href={fields.url}
							{...getLinkTargetProps(fields.isInternal)}
							className={`app-btn content-layout-button ${
								fields.type?.[0]?.toLowerCase() === "outline" ? "app-btn--outline" : "app-btn--primary"
							} rounded-5 px-3 py-1 d-flex align-items-center justify-content-center`}
						>
							{fields.title}
						</Link>
					)}
					{!fields.url && fields.title && <span className={inlineEntryCardClass}>{fields.title}</span>}
				</span>
			);
		},
		[INLINES.ASSET_HYPERLINK]: (node, children) => {
			const asset = node.data.target?.fields;
			if (!asset?.file) return null;

			const fileUrl = asset.file.url;
			const fileName = asset.file.fileName;
			const title = asset.title || fileName;

			let linkText = "";
			if (typeof children === "string") {
				linkText = children;
			} else if (Array.isArray(children)) {
				linkText = children.join("");
			}

			return (
				<span className="action-link-item">
					<Link
						href={fileName ? getPdfUrl(fileName) : getSafeImageSrc(fileUrl)}
						target="_blank"
						rel="noopener noreferrer"
						className="link-element text-primary d-flex align-items-center justify-content-between justify-content-md-start w-100"
						aria-label={title}
					>
						<span className="d-flex align-items-center">
							<span className="text-primary fs-18">{linkText}</span>
						</span>
					</Link>
				</span>
			);
		},
	},
};

export default function ContentLayout({
	data,
}: Readonly<{
	data: ContentLayoutData;
}>) {
	const sectionIcon = getSafeImageSrc(data?.icons?.[0]?.fields?.icon?.fields?.file?.url);

	const contactCards = data?.sections?.[0]?.fields?.cards ?? [];
	const dyanmicStyles = data?.theme?.[0]?.fields.dynamicStyles;
	const paddingTrue = dyanmicStyles?.paddingTop || false;
	const [openAccordions, setOpenAccordions] = useState<number[]>([]);

	function toggleAccordion(index: number) {
		setOpenAccordions((prev) => {
			if (prev.includes(index)) {
				return prev.filter((i) => i !== index);
			} else {
				return [...prev, index];
			}
		});
	}

	return (
		<section className="container-xxl content-layout-section">
			<div className={`px-md-3 px-1 mb-0  ${paddingTrue ? "p-60" : ""}`}>
				{/* Section title */}
				{data?.title && (
					<div className="d-flex align-items-center mb-3">
						{sectionIcon && (
							<Image
								className="section-title-icon"
								src={sectionIcon}
								alt={UITexts.sectionIcon}
								width={SIZE.fourty}
								height={SIZE.fourty}
							/>
						)}
						<p className={`customh3 text-primary text-h2 mb-0 ms-0`}>{data?.title}</p>
					</div>
				)}
				{data?.subTitle && (
					<div className="text-primary mb-0 ms-0 content-layout-title fw-semibold">
						{documentToReactComponents(data.subTitle, options)}
					</div>
				)}

				{data?.secondaryContent && (
					<div className="lh-md text-body mb-4  rich-secondary-content org-card">
						{documentToReactComponents(data.secondaryContent, options)}
					</div>
				)}

				{/* Description  */}
				{data?.description && (
					<div className="lh-md text-body rich-data subtitle-description-gap">
						{documentToReactComponents(data.description, options)}
					</div>
				)}
				{data?.primaryContent && (
					<div className="text-body rich-data rich-primary-content content-gap">
						{documentToReactComponents(data.primaryContent, options)}
					</div>
				)}

				{data?.actions?.[0]?.fields?.title && (
					<div>
						<Link
							href={data.actions[0].fields?.link?.[0]?.fields?.url || "#"}
							{...getLinkTargetProps(data.actions[0].fields?.link?.[0]?.fields?.isInternal)}
							className={`app-btn rounded-5 d-inline-flex align-items-center justify-content-center content-layout-button ${
								data.actions[0].fields?.type?.[0]?.toLowerCase() === "primary"
									? "app-btn--primary"
									: "app-btn--outline"
							}`}
						>
							{data.actions[0].fields?.title}
						</Link>
					</div>
				)}

				{data.accordians && data.accordians.length > 0 && (
					<div className="accordion content-layout-section" aria-label={UITexts.accordionContent}>
						{data.accordians.map((accordion: AccordionItem, index: number) => {
							const isOpen = openAccordions.includes(index);
							const accordionId =
								(accordion as AccordionItem & { sys?: { id?: string } })?.sys?.id ??
								accordion.fields.title;
							return (
								<div key={accordionId} className="acc-item overflow-hidden border">
									<button
										className={`accordion-button ${
											isOpen ? "" : "collapsed"
										} py-3  fw-semibold text-primary`}
										type="button"
										aria-expanded={isOpen}
										onClick={() => toggleAccordion(index)}
										aria-controls={`collapse${index}`}
										aria-label={`${
											isOpen ? UITexts.collapse : UITexts.expand
										} ${accordion.fields.title}`}
									>
										<div className="d-flex justify-content-between align-items-center w-100">
											<span>{accordion.fields.title}</span>
											<FontAwesomeIcon
												icon={isOpen ? faMinus : faPlus}
												className="accordion-plus-minus"
												aria-hidden="true"
											/>
										</div>
									</button>
									<div
										id={`collapse${index}`}
										className={`accordion-collapse collapse ${isOpen ? "show" : ""}`}
									>
										<div className="accordion-body rich-data">
											{accordion.fields.description && (
												<div className="lh-md text-body">
													{documentToReactComponents(accordion.fields.description, options)}
												</div>
											)}
										</div>
									</div>
								</div>
							);
						})}
					</div>
				)}

				{/* Cards */}
				{data?.cards?.map((card) => {
					const icons = card.fields.icons || [];
					const cardId =
						(card as typeof card & { sys?: { id?: string } })?.sys?.id ?? card.fields.title ?? UITexts.pdf;

					const pdfIcon = icons.find((i) => i.fields.icon?.fields?.title === UITexts.pdfIcon);

					const linkIcon = icons.find((i) => i.fields.icon?.fields?.title === UITexts.linkIcon);

					const pdfIconUrl = getSafeImageSrc(pdfIcon?.fields?.icon?.fields?.file?.url);

					const linkIconUrl = getSafeImageSrc(linkIcon?.fields?.icon?.fields?.file?.url);

					const checkIconUrl = card.fields.icons?.[0]?.fields?.icon?.fields?.file?.url;

					return (
						<div key={cardId} className="org-card">
							{card.fields.title && <p className="org-card-title mb-1">{card.fields.title}</p>}

							{card.fields.subTitle && (
								<div className="org-card-subtitle mb-2">
									{documentToReactComponents(card.fields.subTitle, options)}
								</div>
							)}
							<div className="pdf-row">
								{pdfIconUrl && (
									<Image
										src={pdfIconUrl}
										alt={UITexts.pdf}
										width={SIZE.thirtySix}
										height={SIZE.thirtySix}
										className="pdf-icon me-3"
									/>
								)}

								<div className="pdf-text">
									{card.fields.content && documentToReactComponents(card.fields.content, options)}
								</div>

								{linkIconUrl && (
									<div className="pdf-link-icon">
										<Image
											src={linkIconUrl}
											alt={UITexts.externalLink}
											width={SIZE.twentyTwo}
											height={SIZE.twentyTwo}
										/>
									</div>
								)}
							</div>
							{Array.isArray(card.fields.bulletPoints) && card.fields.bulletPoints.length > 0 && (
								<ul className="org-card-list text-body">
									{card.fields.bulletPoints.map((point) => (
										<li key={point} className="org-card-item">
											{checkIconUrl && (
												<Image
													src={getSafeImageSrc(checkIconUrl)}
													alt="check"
													width={SIZE.twenty}
													height={SIZE.twenty}
												/>
											)}
											<span className="org-card-text">{point}</span>
										</li>
									))}
								</ul>
							)}
						</div>
					);
				})}

				{contactCards.length > 0 && (
					<div className="contact-cards-wrapper">
						{contactCards.map((card) => {
							const cardFields = card?.fields;
							const contactCardId =
								(card as typeof card & { sys?: { id?: string } })?.sys?.id ??
								cardFields?.title ??
								UITexts.image;
							const iconUrl = cardFields?.icons?.[0]?.fields?.icon?.fields?.file?.url;
							const linkTitle = cardFields?.actions?.[0]?.fields?.title ?? "";
							const linkUrl = cardFields?.actions?.[0]?.fields?.url ?? "#";
							const linkIcon = getSafeImageSrc(
								cardFields?.actions?.[0]?.fields?.icons?.[0]?.fields?.icon?.fields?.file?.url,
							);

              return (
                <div key={contactCardId} className="contact-card d-flex ">
                  <div className="contact-card-icon pe-3">
                    {iconUrl && (
                      <Image
                        src={getSafeImageSrc(iconUrl)}
                        alt={UITexts.image}
                        width={SIZE.thirtySix}
                        height={SIZE.thirtySix}
                      />
                    )}
                  </div>
                  <div>
                    <p className="customh5 contact-card-header text-primary fw-semibold mb-3 ">
                      {cardFields?.title}
                    </p>

										<div className="contact-card-content card-data">
											{cardFields?.content &&
												documentToReactComponents(cardFields.content, options)}
										</div>
										{linkTitle && (
											<div>
												{linkTitle && (
													<div className="contact-card-link mt-2">
														<Link
															href={linkUrl}
															target="_blank"
															rel={UITexts.noopenerNoreferrer}
															className="d-flex justify-content-center gap-1 mx-0"
														>
															<span className="text-nowrap text-primary">
																{linkTitle}
															</span>
															{linkIcon && (
																<Image
																	className="mt-1"
																	src={linkIcon}
																	alt={UITexts.externalLink}
																	width={SIZE.ten}
																	height={SIZE.ten}
																/>
															)}
														</Link>
													</div>
												)}
											</div>
										)}
									</div>
								</div>
							);
						})}
					</div>
				)}
			</div>
		</section>
	);
}
