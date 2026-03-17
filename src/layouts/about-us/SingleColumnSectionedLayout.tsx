"use client";

import { useState } from "react";
import { documentToReactComponents } from "@contentful/rich-text-react-renderer";
import { INLINES, BLOCKS, Block, Inline } from "@contentful/rich-text-types";
import Image from "next/image";
import FormComponent from "@/components/FormComponent";
import { getSafeImageSrc } from "@/utils/commonHelper";
import "@/styles/SingleColumnSectionedLayout.css";
import "@/styles/DropdownForm.css";
import "@/styles/NewsSectionLayout.css";
import { SIZE, UITexts } from "@/utils/constants";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faChevronRight } from "@fortawesome/free-solid-svg-icons";
import { PrivacyProgramData } from "@/types/singleColumnSectionedLayout.types";
import type { FormSection } from "@/types/dynamicForm.types";
import Link from "next/link";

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
		[BLOCKS.HEADING_2]: (_node: Block | Inline, children: React.ReactNode) => (
			<p className="customh2">{children}</p>
		),
		[BLOCKS.HEADING_3]: (_node: Block | Inline, children: React.ReactNode) => (
			<p className="customh3">{children}</p>
		),
		[BLOCKS.HEADING_4]: (_node: Block | Inline, children: React.ReactNode) => (
			<p className="customh4">{children}</p>
		),
		[INLINES.EMBEDDED_ENTRY]: (node: Block | Inline) => {
			const fields = node?.data?.target?.fields;
			const imageUrl = fields?.icon?.fields?.file?.url;
			if (!imageUrl) return null;

			return (
				<span className="align-items-center me-2">
					<Image
						src={getSafeImageSrc(imageUrl)}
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

export default function PrivacyProgramPage({ data }: Readonly<{ data: PrivacyProgramData }>) {
	const [openForms, setOpenForms] = useState<Record<string, boolean>>({});

	const openForm = (sectionId: string) => {
		setOpenForms((prev) => ({ ...prev, [sectionId]: true }));
	};

	const closeForm = (sectionId: string) => {
		setOpenForms((prev) => ({ ...prev, [sectionId]: false }));
	};
	if (!data) return null;
	return (
		<main className="container-xxl pb-5 pt-3">
			<div className="px-1 px-md-3">
				{/*cards */}
				<div aria-labelledby={UITexts.cardsHeadingLabel} className="row first-gap gy-0 gx-4">
					{data.cards?.map((card) => {
						const actionUrl = card?.fields?.actions?.[0]?.fields?.url;
						return (
							<div key={card.sys.id} className="col-12 col-lg-6">
								{actionUrl && (
									<Link
										href={actionUrl}
										className="rounded-4 p-3 bg-white shadow-sm d-block link-element privacy-link d-flex align-items-center"
									>
										<p className="text-primary ms-2 privacy-card-title fw-semibold">
											{card?.fields?.title}
											<span className="text-primary" aria-hidden="true">
												<FontAwesomeIcon
													icon={faChevronRight}
													className="small-icon ms-2 pt-2"
												/>
											</span>
										</p>
									</Link>
								)}
							</div>
						);
					})}
				</div>

				<div aria-labelledby={UITexts.sectionHeadingLabel} className="row g-4 mb-5">
					{data.sections?.map((section) => {
						const fields = section?.fields;
						const sectionId = section?.sys?.id;
						const isFormOpen = openForms[sectionId];
						const actions = fields?.actions || [];

						const hasNestedForm = fields?.sections && fields?.sections.length > 0;
						if (!fields?.subTitle) return null;

						return (
							<article key={sectionId} className="col-12">
								<h2 className="text-primary text-h2 top-content">{fields?.title}</h2>
								<div className="text-body">
									{fields?.subTitle && documentToReactComponents(fields?.subTitle, options)}
								</div>
								<div className="bg-secondary rounded-4 p-4">
									<div className="text-body top-content">
										{fields?.description && documentToReactComponents(fields?.description, options)}
									</div>

									{/* buttons*/}
									<div className="d-flex mt-3">
										{actions?.map((action) => {
											const isCloseAction = action?.fields?.slug?.includes("close");
											const isOpenAction = !isCloseAction;
											//open actionwhen form is close
											if (isOpenAction && isFormOpen) return null;
											//close action when form is open
											if (isCloseAction && !isFormOpen) return null;

											return (
												<button
													key={action?.sys?.id}
													type="button"
													className={`btn ${
														isCloseAction
															? "btn-close-action  ms-auto text-primary fw-semibold rounded-5 top-content open-btn-action"
															: "app-btn app-btn--primary rounded-5 open-btn-action"
													}`}
													onClick={() =>
														isCloseAction ? closeForm(sectionId) : openForm(sectionId)
													}
													aria-expanded={isFormOpen}
													aria-controls={`form-${sectionId}`}
												>
													{action?.fields?.title}
												</button>
											);
										})}
									</div>

									{/* form */}
									{isFormOpen && hasNestedForm && (
										<div
											className="mt-4 bg-white text-body form-component rounded-5"
											id={`form-${sectionId}`}
											tabIndex={-1}
										>
											<FormComponent
												data={{
													slug: fields?.slug,
													sections: (fields?.sections ?? []) as FormSection[],
													cards: fields?.cards ?? [],
												}}
											/>
										</div>
									)}
								</div>
							</article>
						);
					})}
				</div>

				{/* info */}
				{data?.sections?.[2]?.fields?.cards && (
					<section aria-labelledby={UITexts.infoHeadingLabel}>
						<div className="text-primary fw-semibold primary-text">
							{data?.sections?.[2]?.fields?.primaryContent &&
								documentToReactComponents(data?.sections?.[2]?.fields?.primaryContent, options)}
						</div>
						<div className="mt-4">
							{data?.sections?.[2]?.fields?.cards?.map((card) => {
								const fields = card?.fields;
								const iconUrl = fields?.icons?.[0]?.fields?.icon?.fields?.file?.url;
								const iconAlt = fields?.icons?.[0]?.fields?.icon?.fields?.title;

								return (
									<div key={card?.sys?.id} className="d-flex align-items-start top-content">
										{/* icon */}
										{iconUrl && (
											<Image
												src={getSafeImageSrc(iconUrl)}
												alt={iconAlt || UITexts.icon}
												width={SIZE.thirtySix}
												height={SIZE.thirtySix}
												className="me-3 mt-1 flex-shrink-0"
											/>
										)}

										<div>
											<p className="customh4 text-primary icon-card-title ">{fields?.title}</p>
											<div className="text-body privacy-info-content">
												{fields?.content && documentToReactComponents(fields?.content, options)}
											</div>
										</div>
									</div>
								);
							})}
						</div>
					</section>
				)}
			</div>
		</main>
	);
}
