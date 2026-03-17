"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { documentToReactComponents, Options } from "@contentful/rich-text-react-renderer";
import { INLINES, BLOCKS, Document } from "@contentful/rich-text-types";
import "@/styles/ContentWithActionCards.css";

import {
	ContentWithActionCardsProps,
	ContentfulAction,
	EmbeddedEntryNode,
	CardBoxProps,
} from "@/types/contentWithActionCards.types";
import { SIZE, UITexts } from "@/utils/constants";
import { getSafeImageSrc } from "@/utils/commonHelper";
import Link from "next/link";
import { getPdfUrl } from "@/utils/getPdfUrl";

type AssetHyperlinkNode = {
	data: {
		target?: {
			fields?: {
				file?: {
					fileName?: string;
					url?: string;
				};
			};
		};
	};
	content?: Array<{ value?: string }>;
};

type HyperlinkNode = {
	data: { uri?: string };
	content?: Array<{ value?: string }>;
};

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
	renderNode: {
		[BLOCKS.HEADING_2]: (_node, children) => <p className="customh2">{children}</p>,
		[INLINES.EMBEDDED_ENTRY]: (node) => {
			const typedNode = node as EmbeddedEntryNode;
			const iconUrl = typedNode.data.target?.fields?.icon?.fields?.file?.url;

			return iconUrl ? <Image src={getSafeImageSrc(iconUrl)} alt="" width={16} height={16} /> : null;
		},
		[INLINES.ASSET_HYPERLINK]: (node) => {
			const typedNode = node as AssetHyperlinkNode;
			const { file } = typedNode.data.target?.fields || {};
			const fileName = file?.fileName;
			const fileUrl = file?.url;
			const linkText = typedNode.content?.[0]?.value || UITexts.download;

			if (!fileUrl) return null;
			const href = fileName ? getPdfUrl(fileName) : getSafeImageSrc(fileUrl);

			return (
				<Link href={href} target="_blank" rel="noopener noreferrer" className="asset-link">
					{linkText}
				</Link>
			);
		},
		[INLINES.HYPERLINK]: (node) => {
			const typedNode = node as HyperlinkNode;
			const url = typedNode.data.uri;
			if (!url) return null;
			const linkText = typedNode.content?.[0]?.value || url;

			return (
				<Link href={url} rel="noopener noreferrer" className="text-link text-underline">
					<span className="text-underline">{linkText}</span>
				</Link>
			);
		},
	},
};
export default function ContentWithActionCards({ data }: Readonly<ContentWithActionCardsProps>) {
	const router = useRouter();

	const {
		title,
		subTitle,
		description,
		primaryContent,
		secondaryContent,
		cards = [],
		bulletPoints = [],
		icons = [],
	} = data;

	const hasCards = cards.length > 0;

	const checkIcon = icons?.[0]?.fields?.icon?.fields?.file?.url ?? null;

	const renderContent = (value?: Document | string | null) => {
		if (!value) {
			return null;
		}

		if (typeof value === "string") {
			return value;
		}

		return documentToReactComponents(value, richTextOptions);
	};

	return (
		<div className="container-xxl content-with-action-cards">
			<div className="px-md-3 px-1 bottom-styles">
				{/* LEFT COLUMN */}
				{title && (
					<div className="p-60 row align-items-start">
						<div className={`col-12 ${hasCards ? "col-lg-6" : "col-lg-12"}`}>
							{title && <h2 className="page-title">{title}</h2>}
							{subTitle && <div className="sub-title text-body">{renderContent(subTitle)}</div>}
							{description && (
								<div className="text-body description-content">{renderContent(description)}</div>
							)}
							<div className="d-flex flex-column gap-3 mt-2 text-body bullet-row">
								{bulletPoints.map((point, index) => {
									const key = typeof point === "string" ? `${point}-${index}` : `richtext-${index}`;

									return (
										<div key={key} className="d-flex gap-1 align-items-start">
											{checkIcon && (
												<Image
													src={getSafeImageSrc(checkIcon)}
													alt={UITexts.icon}
													width={SIZE.twentyFour}
													height={SIZE.twentyFour}
													className="bullet-icon"
												/>
											)}
											<div>{renderContent(point)}</div>
										</div>
									);
								})}
								{secondaryContent && (
									<div className="text-body secondary-content ">
										{renderContent(secondaryContent)}
									</div>
								)}
							</div>
						</div>

						{/* RIGHT COLUMN — DESKTOP ONLY */}
						{hasCards && (
							<div className="col-12 col-lg-6 card-desktop d-flex justify-content-start justify-content-lg-end">
								<CardBox cards={cards} router={router} />
							</div>
						)}
					</div>
				)}
				{primaryContent && <div className="text-body rich-content">{renderContent(primaryContent)}</div>}
			</div>
		</div>
	);
}

/*CARD BOX */

function CardBox({ cards, router }: Readonly<CardBoxProps>) {
	const handleActionClick = (action: ContentfulAction) => {
		const target = action.fields.link?.[0]?.fields;
		if (!target?.url) return;

		if (target.isInternal) {
			router.push(target.url);
		} else {
			window.open(target.url, "_blank", "noopener,noreferrer");
		}
	};

	return (
		<div className="card-box">
			{cards.map((card) => {
				const { title, subTitle, actions = [], content } = card.fields;

				return (
					<div key={card.sys.id}>
						<p className="customh3 card-title fw-semibold mb-2 icon-card-title ">{title}</p>

						{subTitle && (
							<div className="text-muted small tabs-title">
								{typeof subTitle === "string" ? subTitle : documentToReactComponents(subTitle)}
							</div>
						)}

						<div className="d-grid card-actions-wrapper">
							{actions.map((action) => {
								const iconUrl = action.fields.icon?.fields?.file?.url;

								return (
									<button
										key={action.fields.slug}
										onClick={() => handleActionClick(action)}
										className="card-action-btn"
									>
										<span className="card-action-text ">{action.fields.title}</span>

										{iconUrl && (
											<Image
												src={getSafeImageSrc(iconUrl)}
												alt=""
												width={SIZE.twenty}
												height={SIZE.twenty}
												className="card-action-icon"
											/>
										)}
									</button>
								);
							})}
						</div>

						{content && (
							<div className="text-secondary text-para mt-4">
								{typeof content === "string"
									? content
									: documentToReactComponents(content, richTextOptions)}
							</div>
						)}
					</div>
				);
			})}
		</div>
	);
}
