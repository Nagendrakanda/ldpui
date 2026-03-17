"use client";

import { useMemo, useState, useRef, useEffect, FC } from "react";
import Image from "next/image";
import { documentToReactComponents } from "@contentful/rich-text-react-renderer";
import type { Document } from "@contentful/rich-text-types";
import "@/styles/BackgroundImageCard.css";
import "@/styles/RenderActionButton.css";
import { SIZE, UITexts } from "@/utils/constants";
import { getLinkTargetProps, getSafeImageSrc } from "@/utils/commonHelper";
import { isExternalWebsiteLink } from "@/utils/linkUtils";
import { BackgroundImageCardProps, RichTextNode } from "@/types/backgroundImageCard.types";
import Link from "next/link";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faMagnifyingGlass, faChevronDown } from "@fortawesome/free-solid-svg-icons";
import { useIsMobile } from "@/utils/useIsMobile";

const BackgroundImageCard: FC<BackgroundImageCardProps> = ({ data }) => {
	const getRichTextPlain = (doc?: Document | null): string => {
		if (!doc) return "";

		const visit = (node: RichTextNode): string => {
			if (!node) return "";
			if (node.nodeType === "text") return node.value ?? "";
			if (Array.isArray(node.content)) {
				return node.content.map(visit).join("");
			}
			return "";
		};

		return visit(doc).replaceAll(/\s+/g, " ").trim();
	};

	// Get forms early for hook initialization
	const forms = data?.sections?.[0]?.fields?.forms?.[0]?.fields;

	// All hooks must be called unconditionally at the top
	const placeholderText = forms?.placeholder ?? UITexts.selectState;

	const [selectedState, setSelectedState] = useState<string>(placeholderText);
	const [stateCode, setStateCode] = useState("");
	const [open, setOpen] = useState(false);
	const [searchTerm, setSearchTerm] = useState<string>("");
	const dropdownRef = useRef<HTMLDivElement>(null);
	const searchInputRef = useRef<HTMLInputElement>(null);
	const isMobile = useIsMobile();

	// Logic for state code separation
	const processedStates = useMemo(() => {
		if (!forms?.options) return [];
		return forms.options
			.map((s: string) => {
				const [name, code] = s.split("-");
				return { name, code };
			})
			.sort((a, b) => a.name.localeCompare(b.name));
	}, [forms]);

	useEffect(() => {
		const handler = (e: MouseEvent) => {
			if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
				setOpen(false);
			}
		};
		document.addEventListener("mousedown", handler);
		return () => document.removeEventListener("mousedown", handler);
	}, []);

	useEffect(() => {
		if (!open) {
			const id = requestAnimationFrame(() => setSearchTerm(""));
			return () => cancelAnimationFrame(id);
		}
		requestAnimationFrame(() => {
			searchInputRef.current?.focus();
		});
	}, [open]);

	const filteredStates = useMemo(() => {
		if (!searchTerm) return processedStates;

		return processedStates.filter((state) => state.name.toLowerCase().startsWith(searchTerm.toLowerCase()));
	}, [processedStates, searchTerm]);

	const { title, description, primaryImage, secondaryImage, cards, sections, actions } = data;

	const getImageAlt = (imageFields?: { title?: string; description?: string }): string =>
		imageFields?.description?.trim() || imageFields?.title?.trim() || title?.trim() || UITexts.hero;

	//image
	const primaryImageFields = primaryImage?.[0]?.fields;
	const secondaryImageFields = secondaryImage?.[0]?.fields;
	const primaryImageUrl = getSafeImageSrc(primaryImageFields?.file?.url);
	const secondaryImageUrl = getSafeImageSrc(secondaryImageFields?.file?.url);
	const primaryImageAlt = getImageAlt(primaryImageFields);
	const secondaryImageAlt = getImageAlt(secondaryImageFields);

	const pageActionRaw = actions?.[0]?.fields;
	const sectionActionRaw = sections?.[0]?.fields?.actions?.[0]?.fields;

	//buttons
	const pageActionButton = {
		title: pageActionRaw?.title,
		url: pageActionRaw?.link?.[0]?.fields?.url,
		isInternal: pageActionRaw?.link?.[0]?.fields?.isInternal,
	};

	const sectionActionButton = {
		title: sectionActionRaw?.title,
		url: sectionActionRaw?.link?.[0]?.fields?.url,
		isInternal: sectionActionRaw?.link?.[0]?.fields?.isInternal,
	};

	const visibleCards = useMemo(() => {
		if (!Array.isArray(cards)) {
			return [];
		}

		const seenIds = new Set<string>();

		return cards.filter((card) => {
			const id = card?.sys?.id ?? "";
			const fields = card?.fields;
			const hasTitle = Boolean(fields?.title?.trim());
			const hasSubtitle = Boolean(getRichTextPlain(fields?.subTitle));
			const hasIcon = Boolean(fields?.icons?.[0]?.fields?.icon?.fields?.file?.url);
			const hasRenderableContent = hasTitle || hasSubtitle || hasIcon;

			if (!hasRenderableContent) {
				return false;
			}

			if (!id) {
				return true;
			}

			if (seenIds.has(id)) {
				return false;
			}

			seenIds.add(id);
			return true;
		});
	}, [cards]);

	if (!data) return null;

	const hasCards = visibleCards.length > 0;
	const hasPageButton = !!pageActionButton?.url;
	const hasDropdown = !!forms;

	const sectionActionBaseUrl = sectionActionButton?.url ?? "";
	const finalUrl = stateCode ? `${sectionActionBaseUrl}${stateCode}` : sectionActionBaseUrl;
	const isStateSelected = Boolean(stateCode);
	const isSectionExternal = finalUrl ? isExternalWebsiteLink(finalUrl) : false;

	const handleSelect = (state: string, code: string) => {
		setSelectedState(state);
		setStateCode(code);
		setOpen(false);
	};

	const placeholderdata = isStateSelected ? "" : "text-muted";

	return (
		<div className="container-xxl bottom-styles mt-2">
			<div className="px-md-3 d-flex flex-column gap-4">
				<div className="bg-light rounded-4 overflow-hidden position-relative text-body">
					{/* code  */}
					<section className="hero-section position-relative overflow-hidden">
						{/* Desktop background */}
						<div className="hero-bg desktop-bg d-none d-lg-block">
							<Image
								src={primaryImageUrl}
								alt={primaryImageAlt}
								fill
								className="object-fit-cover"
								priority
							/>
							<div className="desktop-gradient" />
						</div>
						{/* Tablet background */}
						<div className="tablet-bg d-none d-md-block d-lg-none">
							<Image
								src={secondaryImageUrl}
								alt={secondaryImageAlt}
								fill
								className="object-fit-cover"
								priority
							/>
							<div className="tablet-gradient" />
						</div>

            {/* Content */}
            <div className="container position-relative">
              <div className="row hero-section">
                <div className="col-lg-6 col-md-12 d-flex flex-column justify-content-start justify-content-lg-center py-4 p-md-5 gap-2 ">
                  {title && (
                    <p className="customh3 text-primary lh-sm text-h3">{title}</p>
                  )}

									{description && (
										<div className="text-body">{documentToReactComponents(description)}</div>
									)}

									{hasCards &&
										visibleCards.map((card) => {
											const f = card.fields;
											const iconUrl = getSafeImageSrc(
												f.icons?.[0]?.fields?.icon?.fields?.file?.url,
											);

											return (
												<div key={card.sys.id} className="d-flex align-items-start">
													<div className="d-flex text-start mt-1">
														{iconUrl && (
															<Image
																src={iconUrl}
																width={isMobile ? SIZE.twentyFour : SIZE.thirtySix}
																height={isMobile ? SIZE.twentyFour : SIZE.thirtySix}
																className="me-2 me-md-3"
																alt={UITexts.icon}
															/>
														)}
													</div>

													<div>
														<div
															className="icon-card-title document-sub text-primary fw-semibold text-ellipsis"
															title={f.title}
														>
															{f.title}
														</div>
														<div
															className="text-ellipsis"
															title={getRichTextPlain(f.subTitle)}
														>
															{documentToReactComponents(f.subTitle)}
														</div>
													</div>
												</div>
											);
										})}
									{hasPageButton && (
										<div className="d-flex justify-content-center justify-content-md-start w-100 mt-3">
											<Link
												href={pageActionButton?.url ?? "#"}
												className="app-btn app-btn--primary rounded-pill px-5 py-3 text-white text-decoration-none btn-size"
												{...getLinkTargetProps(pageActionButton.isInternal)}
											>
												{pageActionButton.title}
											</Link>
										</div>
									)}
								</div>
							</div>
						</div>
					</section>
				</div>

        {/* BOTTOM DROPDOWN SECTION*/}
        {hasDropdown && (
          <div className="bg-secondary rounded-4 p-4 mt-5">
            <div className="row align-items-end g-3">
              {/* DROPDOWN */}
              <div className="col-md-6 position-relative" ref={dropdownRef}>
                <p className=" mb-2 d-block dropdown-label">
                  {forms.label}
                </p>

								<button
									type="button"
									className="d-flex justify-content-between align-items-center w-100 border border-secondary-subtle border-1 join-state-dropdown"
									onClick={() => setOpen((prev) => !prev)}
									aria-expanded={open}
								>
									<span
										className={`${placeholderdata} placeholder-text-truncate`}
										title={selectedState}
									>
										{selectedState}
									</span>
									<FontAwesomeIcon
										icon={faChevronDown}
										className={`dropdown-icon ${open ? "rotated" : ""}`}
										aria-hidden="true"
									/>
								</button>

								{open && (
									<ul
										className="dropdown-menu show dropdown-scroll join-state-menu"
										data-bs-popper="none"
									>
										<li className="px-3 py-2">
											<div className="position-relative">
												<FontAwesomeIcon
													icon={faMagnifyingGlass}
													className="position-absolute top-50 start-0 translate-middle-y ms-2 text-muted"
												/>

												<input
													type="text"
													ref={searchInputRef}
													className="form-control search-container"
													value={searchTerm}
													onChange={(e) => setSearchTerm(e.target.value)}
													onClick={(e) => e.stopPropagation()}
													onKeyDown={(e) => {
														if (e.key === "Enter" && filteredStates.length > 0) {
															handleSelect(
																filteredStates[0].name,
																filteredStates[0].code,
															);
															setSearchTerm("");
														}
													}}
												/>
											</div>
										</li>
										{filteredStates?.length > 0 ? (
											filteredStates?.map((s) => {
												const isSelected = selectedState === s?.name;
												return (
													<li key={s?.name}>
														<button
															className={`dropdown-item ${isSelected ? "selected-state" : ""}`}
															onClick={() => handleSelect(s.name, s.code)}
														>
															{s.name}
														</button>
													</li>
												);
											})
										) : (
											<li className="px-3 py-2 text-muted">{UITexts.noResultsFound}</li>
										)}
									</ul>
								)}
							</div>

							{/*BUTTON */}
							<div className="col-md-6 text-center text-md-start">
								{isStateSelected ? (
									<Link
										href={finalUrl}
										className="app-btn app-btn--primary py-2 px-4 rounded-5 d-inline-block text-decoration-none continue-button text-center"
										{...getLinkTargetProps(sectionActionButton.isInternal)}
										data-external-intercept={isSectionExternal ? "true" : undefined}
									>
										{sectionActionButton.title}
									</Link>
								) : (
									<button
										type="button"
										disabled
										className="app-btn app-btn--primary px-4 rounded-5 button-text disabled"
									>
										{sectionActionButton.title}
									</button>
								)}
							</div>
						</div>
					</div>
				)}
			</div>
		</div>
	);
};

export default BackgroundImageCard;
