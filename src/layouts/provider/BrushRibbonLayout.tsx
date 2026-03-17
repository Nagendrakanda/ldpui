import { documentToReactComponents, Options } from "@contentful/rich-text-react-renderer";
import "@/styles/BrushRibbonLayout.css";
import { BrushRibbonLayoutProps } from "@/types/videoLayout.types";
import { Block, Inline, INLINES } from "@contentful/rich-text-types";
import Image from "next/image";
import { SIZE, UITexts } from "@/utils/constants";
import Link from "next/link";
import { getLinkTargetExternal, getSafeImageSrc, isExternalLink } from "@/utils/commonHelper";

const options = {
	renderNode: {
		[INLINES.EMBEDDED_ENTRY]: (node: Block | Inline) => {
			const fields = node?.data?.target?.fields;
			if (!fields?.icon?.fields?.file?.url) return null;
			return (
				<span className="align-items-center me-2">
					<Image
						src={getSafeImageSrc(fields?.icon?.fields?.file?.url)}
						alt={fields?.icon?.fields?.title}
						width={SIZE.twentyFour}
						height={SIZE.twentyFour}
						className="me-1"
					/>
				</span>
			);
		},
	},
};
const secondaryOptions: Options = {
	renderNode: {
		[INLINES.HYPERLINK]: (node: Block | Inline, children: React.ReactNode) => {
			if (node.nodeType !== INLINES.HYPERLINK) {
				return <>{children}</>;
			}

			const url = node.data.uri;
			const isExternal = isExternalLink(url);

			return (
				<Link
					href={url}
					className="link-element text-primary"
					target={getLinkTargetExternal(isExternal)}
					rel={isExternal ? UITexts.noopenerNoreferrer : undefined}
				>
					{children}
				</Link>
			);
		},
	},
};

export default function BrushRibbonLayout({ data }: Readonly<BrushRibbonLayoutProps>) {
	if (!data) return null;
	const { title, description, primaryImage, secondaryImage, primaryContent, secondaryContent, cards } = data;

	const renderCards = () => {
		return (
			<div className="d-flex flex-column gap-3">
				{cards?.map((card) => {
					const cardFields = card?.fields;
					if (!cardFields) return null;
					const firstLetter = cardFields?.title?.charAt(0) || "";

					return (
						<div
							key={card?.sys?.id}
							className="  d-flex align-items-center shadow-sm bg-white p-1 brush-card pe-3"
						>
							<div
								className="d-flex align-items-center gap-3"
								aria-labelledby={`${UITexts.cardTitle}-${card?.sys?.id}`}
							>
								<div className="rounded-circle gradient-circle bg-primary text-white d-flex align-items-center justify-content-center flex-shrink-0 icon-data ms-3">
									{firstLetter}
								</div>
								<div
									className="flex-grow-1 align-items-center pt-2"
									id={`${UITexts.cardTitle}-${card.sys.id}`}
								>
									{cardFields?.title && (
										<div className="mb-1 text-primary download-app-btn-text">
											{cardFields?.title}
										</div>
									)}
									{cardFields?.content && (
										<div className="text-muted small">
											{documentToReactComponents(cardFields?.content)}
										</div>
									)}
								</div>
							</div>
						</div>
					);
				})}
			</div>
		);
	};
	return (
		<section className="container-xxl">
			<div className="px-md-3 px-1 py-md-3">
				{/* Title */}
				<h2 className="responsive-title text-h2  mt-4 mt-md-4">{title}</h2>

				{/* Description */}
				<div className="mb-5 text-body min-text">{description && documentToReactComponents(description)}</div>

				<div className="row mb-5 g-1 g-md-5 align-items-start">
					{/* Image */}
					<div className="col-12 col-lg-6 col-xl-5 mb-4 mb-md-0 d-flex">
						{primaryImage?.[0] && (
							<div className="img-box flex-grow-1">
								<Image
									src={getSafeImageSrc(primaryImage[0]?.fields?.file?.url)}
									alt={primaryImage[0]?.fields?.title}
									className="rounded-3 brush-primary-image"
									fill
									priority
								/>
							</div>
						)}
					</div>

					{/* cards */}
					<div className="col-12 col-lg-6 col-xl-7 d-flex flex-column brush-cards-wrapper">
						{secondaryImage?.[0] && (
							<div className="brush-secondary-image mb-3">
								<Image
									src={getSafeImageSrc(secondaryImage[0]?.fields?.file?.url)}
									alt={secondaryImage[0]?.fields?.title}
									className="brush-secondary-image-img"
									fill
									priority
								/>
							</div>
						)}

						{cards && cards.length > 0 && renderCards()}
					</div>
				</div>

				{/* primary content */}
				{primaryContent && (
					<div className="mb-5 primary-content min-text">
						{documentToReactComponents(primaryContent, options)}
					</div>
				)}

				{/* secondary content */}
				{secondaryContent && (
					<div className="primary-content mb-5 min-text">
						{documentToReactComponents(secondaryContent, secondaryOptions)}
					</div>
				)}
			</div>
		</section>
	);
}
