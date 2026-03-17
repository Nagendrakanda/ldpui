"use client";
import React, { FC } from "react";
import { documentToReactComponents } from "@contentful/rich-text-react-renderer";
import "@/styles/LatestNews.css";
import "@/styles/BecomeBroker.css";
import "@/styles/NewsSectionLayout.css";
import { formatDate, getSafeImageSrc } from "@/utils/commonHelper";
import { LatestNewsProps, ActionFields, NewsLetter } from "@/types/bannerInterface";
import { SIZE, UITexts } from "@/utils/constants";
import Image from "next/image";
import Link from "next/link";

function isActionArray(value: unknown): value is { fields: ActionFields }[] {
	return (
		Array.isArray(value) &&
		value.every(
			(item) =>
				typeof item === "object" &&
				item !== null &&
				"fields" in item &&
				typeof (item as { fields?: unknown }).fields === "object",
		)
	);
}

type LatestNewsClientProps = LatestNewsProps & { newsLetters?: NewsLetter[] };

const LatestNewsClient: FC<LatestNewsClientProps> = ({ data, newsLetters }) => {
	if (!data) return null;

	const resolvedNewsLetters: NewsLetter[] =
		Array.isArray(newsLetters) && newsLetters.length > 0
			? newsLetters
			: ((data.newsLetters as unknown as NewsLetter[]) ?? []);

	const sortedNews = [...resolvedNewsLetters].sort((a, b) => {
		const dateA = typeof a?.fields?.date === "string" ? new Date(a.fields.date).getTime() : 0;
		const dateB = typeof b?.fields?.date === "string" ? new Date(b.fields.date).getTime() : 0;
		return dateB - dateA;
	});

	const cards = sortedNews.slice(0, 3);

	const title = data?.title;
	const description = data?.description;
	const button = data?.actions?.[0]?.fields;

	return (
		<section className="container-xxl" aria-labelledby={UITexts.latestNewsHeading}>
			<div className="px-md-3 px-1 news-section">
				{/* Heading and desc */}
				<div className="text-start  home-news-header-section">
					{title && (
						<h2 className="latest-news-heading text-heading-primary mb-2 display-6 fw-semibold">{title}</h2>
					)}
					{description && (
						<div className="text-para-primary fw-semibold text-body">
							{documentToReactComponents(description)}
						</div>
					)}
				</div>

				{/* News Cards */}
				<div
					className="row row-cols-1 row-cols-md-2 row-cols-lg-3 g-4 justify-content-center px-md-8"
					aria-label={UITexts.listRecentNewsArticles}
				>
					{cards?.map((cardEntry, idx) => {
						const fields = cardEntry.fields;
						const formattedDate = typeof fields.date === "string" ? formatDate(fields.date) : null;

						const action =
							isActionArray(fields.actions) && fields.actions.length > 0
								? fields.actions[0].fields
								: undefined;

						const cardContent = (
							<>
								{formattedDate && typeof fields.date === "string" && (
									<time dateTime={fields.date} className="text-para-primary  mb-2 mb-md-3l news-date">
										{formattedDate}
									</time>
								)}

								{typeof fields.title === "string" && (
									<p id={`${idx}`} className=" text-primary newscard-title">
										{fields.title}
									</p>
								)}

								{action?.title && (
									<span className="text-primary fw-semibold d-flex align-items-center gap-2 newscard-button mt-auto">
										{action.title}

										{action.icons?.[0] && (
											<Image
												src={getSafeImageSrc(action.icons[0].fields.icon.fields.file.url)}
												alt={action.icons[0].fields.icon.fields.description || ""}
												width={SIZE.twenty}
												height={SIZE.twenty}
												className="p-1 mt-1"
											/>
										)}
									</span>
								)}
							</>
						);

						const newsDetailHref =
							typeof fields.slug === "string" ? `/about/news/${fields.slug}` : undefined;

						return (
							<article
								key={`${fields.title}-${idx}`}
								aria-labelledby={`${idx}`}
								className={`col d-flex ${idx > 0 ? "d-none d-md-flex" : ""} ${
									idx > 1 ? "d-md-none d-lg-flex" : ""
								}`}
							>
								{newsDetailHref ? (
									<Link
										href={newsDetailHref}
										className="card flex-fill shadow-md rounded-4 border-2 border-light card-padding d-flex flex-column"
										aria-label={`${action?.title ?? "Read"} ${fields.title}`}
									>
										{cardContent}
									</Link>
								) : (
									<div className="card flex-fill shadow-md rounded-4 border-2 border-light card-padding d-flex flex-column">
										{cardContent}
									</div>
								)}
							</article>
						);
					})}
				</div>
				<div>
					{button?.title && (
						<div className="text-center home-news-button-section">
							<Link
								href={button.url}
								aria-label={`See more news - ${button.title}`}
								className="app-btn px-5 py-3 rounded-5 app-btn--outline news-button fw-semibold"
							>
								{button.title}
							</Link>
						</div>
					)}
				</div>
			</div>
		</section>
	);
};
export default LatestNewsClient;
