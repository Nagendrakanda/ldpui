"use client";
import { useState, useMemo, useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import Link from "next/link";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faChevronDown } from "@fortawesome/free-solid-svg-icons";
import { camelCaseSlug } from "@/utils/subNavConfig";
import { UITexts } from "@/utils/constants";
import type { SubNavbarClientProps, NavItem, NavLink } from "@/types/subNav.types";
import "../../styles/Subnav.css";
import { getLinkTarget } from "@/utils/commonHelper";

export default function SubNavbarClient({ subNavConfig }: Readonly<SubNavbarClientProps>) {
	const pathname = usePathname();
	const [openMenuKey, setOpenMenuKey] = useState<string | null>(null);
	const [tabFocusOnly, setTabFocusOnly] = useState(false);

	const dropdownContainerRef = useRef<HTMLDivElement>(null);
	const firstDropdownItemRef = useRef<HTMLAnchorElement>(null);
	const typeaheadStateRef = useRef<{
		buffer: string;
		timeoutId: ReturnType<typeof setTimeout> | null;
	}>({ buffer: "", timeoutId: null });

	useEffect(() => {
		const handleClickOutside = (event: MouseEvent) => {
			if (dropdownContainerRef.current && !dropdownContainerRef.current.contains(event.target as Node)) {
				setOpenMenuKey(null);
			}
		};

		if (openMenuKey) {
			document.addEventListener("mousedown", handleClickOutside);
		} else {
			document.removeEventListener("mousedown", handleClickOutside);
		}

		return () => document.removeEventListener("mousedown", handleClickOutside);
	}, [openMenuKey]);

	useEffect(() => {
		const handleEscapeKey = () => {
			if (!openMenuKey) return;

			setOpenMenuKey(null);

			const menuId = `dropdown-${openMenuKey.split("-")[1]}`;
			const button = document.getElementById(`${menuId}-button`);
			button?.focus();
		};

		const handleArrowNavigation = (event: KeyboardEvent, focusedElement: HTMLElement) => {
			const isToggleButton = focusedElement.classList.contains("dropdown-toggle");
			const isDropdownItem = focusedElement.classList.contains("subnavbar-dropdown-item");

			if (isToggleButton && event.key === "ArrowDown") {
				event.preventDefault();
				setOpenMenuKey(focusedElement.id.replace("-button", ""));
				setTimeout(() => firstDropdownItemRef.current?.focus(), 0);
				return;
			}

			if (!isDropdownItem) return;

			event.preventDefault();

			const sibling =
				event.key === "ArrowUp" ? focusedElement.previousElementSibling : focusedElement.nextElementSibling;

			(sibling as HTMLElement | null)?.focus();
		};

		const handleKeyDown = (event: KeyboardEvent) => {
			const focusedElement = document.activeElement as HTMLElement | null;
			if (!focusedElement) return;

			if (event.key === "Escape") {
				handleEscapeKey();
				return;
			}

			if (event.key === "ArrowDown" || event.key === "ArrowUp") {
				handleArrowNavigation(event, focusedElement);
			}
		};

		document.addEventListener("keydown", handleKeyDown);
		return () => document.removeEventListener("keydown", handleKeyDown);
	}, [openMenuKey]);

	useEffect(() => {
		const handleKeyDown = (event: KeyboardEvent) => {
			setTabFocusOnly(event.key === "Tab");
		};
		document.addEventListener("keydown", handleKeyDown);
		return () => document.removeEventListener("keydown", handleKeyDown);
	}, []);

	const currentPersona = useMemo(() => {
		if (!subNavConfig) return null;

		const keys = Object.keys(subNavConfig);
		const firstSegment = pathname.split("/")[1];

		const directMatch = keys.find((key) => pathname.startsWith(`/${key}`));

		if (directMatch) return directMatch;

		const navigationMatch = keys.find(
			(key) => key.toLowerCase() === `${camelCaseSlug(firstSegment).toLowerCase()}navigation`,
		);

		if (navigationMatch) return navigationMatch;

		return null;
	}, [pathname, subNavConfig]);

	const handleMenuToggle = (menuKey: string): void => {
		setOpenMenuKey(openMenuKey === menuKey ? null : menuKey);
	};

	const handleMenuClose = (): void => {
		setOpenMenuKey(null);
	};

	const handleTypeahead = (e: React.KeyboardEvent, root?: HTMLElement | null) => {
		if (e.key.length !== 1) return;
		const scope = root ?? (e.currentTarget as HTMLElement);
		const items = Array.from(scope.querySelectorAll<HTMLElement>("[data-search]"));
		if (items.length === 0) return;

		const state = typeaheadStateRef.current;
		state.buffer = `${state.buffer}${e.key.toLowerCase()}`;
		if (state.timeoutId) {
			globalThis.clearTimeout(state.timeoutId);
		}
		state.timeoutId = globalThis.setTimeout(() => {
			typeaheadStateRef.current = { buffer: "", timeoutId: null };
		}, 500);

		const match = items.find((item) => {
			const text = (item.dataset.search ?? item.textContent ?? "").trim().toLowerCase();
			return text.startsWith(state.buffer);
		});
		if (match) {
			e.preventDefault();
			match.focus();
		}
	};

	const normalizePath = (path?: string): string => {
		if (!path) return "";
		// Strip both query string and hash
		const withoutHash = path.split("#")[0];
		const [withoutQuery] = withoutHash.split("?");
		if (!withoutQuery) return "";
		return withoutQuery.length > 1 ? withoutQuery.replace(/\/+$/, "") : withoutQuery;
	};

	const isActivePath = (href?: string, exactMatch = false): boolean => {
		if (!href) return false;
		const normalizedHref = normalizePath(href);
		const normalizedPathname = normalizePath(pathname);
		if (!normalizedHref || normalizedHref === "/") return normalizedPathname === normalizedHref;
		if (exactMatch) return normalizedPathname === normalizedHref;
		return normalizedPathname === normalizedHref || normalizedPathname.startsWith(normalizedHref + "/");
	};

	const getPathMatchScore = (href?: string): number => {
		if (!href) return -1;
		const normalizedHref = normalizePath(href);
		const normalizedPathname = normalizePath(pathname);
		if (!normalizedHref || normalizedHref === "/") return normalizedPathname === "/" ? 1 : -1;
		if (normalizedPathname === normalizedHref) return normalizedHref.length;
		if (normalizedPathname.startsWith(`${normalizedHref}/`)) return normalizedHref.length;
		return -1;
	};

	const getBestMatchingHref = (hrefs: Array<string | undefined>): string | null => {
		let bestHref: string | null = null;
		let bestScore = -1;
		for (const href of hrefs) {
			const score = getPathMatchScore(href);
			if (score > bestScore) {
				bestScore = score;
				bestHref = href ? normalizePath(href) : null;
			}
		}
		return bestHref;
	};

	const getSlugFromHref = (href?: string): string => {
		if (!href) return "";
		const cleaned = href.split(/[?#]/)[0].replace(/\/+$/, "");
		if (!cleaned) return "";
		const segments = cleaned.split("/").filter(Boolean);
		return segments.at(-1)?.toLowerCase() ?? "";
	};

	const isOverviewSlug = (slug?: string): boolean => {
		const normalized = (slug ?? "").trim().toLowerCase();
		return normalized.includes("overview");
	};

	const shouldRenderSubNavLink = (item: NavItem): boolean => {
		if (!item.href) return false;
		const slugToCheck = item.slug || getSlugFromHref(item.href);
		return !isOverviewSlug(slugToCheck);
	};

	const renderSingleLink = (item: NavItem) => {
		const href = item.href;
		if (!href || !shouldRenderSubNavLink(item)) return null;

		const singleHref = buildHref(href, item.linkedFormSlug);
		const active = isActivePath(singleHref, true);

		return (
			<Link
				href={singleHref}
				className={`subnav-item btn text-decoration-none px-2 py-0 ${active ? "subnavbar-link-active" : ""}`}
				aria-current={active ? "page" : undefined}
				target={getLinkTarget(item.isInternal)}
			>
				{item.text}
			</Link>
		);
	};

	if (!currentPersona || !subNavConfig[currentPersona]?.items) return null;

	const items = subNavConfig[currentPersona].items;
	const buildHref = (href: string, linkedFormSlug?: string): string =>
		linkedFormSlug ? `${href}?form=${linkedFormSlug}` : href;

	const prettyName = currentPersona.replaceAll(/([A-Z])/g, " $1").replace(/^\w/, (c) => c.toUpperCase());
	const rawAlignment = subNavConfig[currentPersona]?.subNavbarAlignment?.toLowerCase();
	let alignment = "subnav-align-left";
	if (rawAlignment === "center") {
		alignment = "subnav-align-center";
	} else if (rawAlignment === "right") {
		alignment = "subnav-align-right";
	}

	return (
		<div ref={dropdownContainerRef} className={tabFocusOnly ? "subnav-tab-focus" : undefined}>
			{/* Desktop nav */}
			<nav
				className={`subnavbar-desktop border-bottom py-2 py-md-2 d-none d-lg-flex gap-1 bg-subnav ${alignment}`}
				aria-label={`${prettyName} ${UITexts.sectionNavigation}`}
				role="navigation"
			>
				<div className="text-body container-xxl">
					{items?.map((item: NavItem, index: number) => {
						const menuKey = `desktop-${index}`;
						const menuId = `dropdown-${index}`;

						return (
							<div key={item.text} className="subnavbar-item position-relative d-inline-block px-md-1">
								{item.dropDown ? (
									(() => {
										const dropdownBestMatch = getBestMatchingHref(
											item.dropDown.map((ddItem: NavLink) => ddItem.href),
										);

										return (
											<>
										{/* Toggle button */}
										<button
											className={`dropdown-toggle subnavbar-toggle border-0 bg-transparent${
												dropdownBestMatch
													? " subnavbar-toggle-active"
													: ""
											}`}
											onClick={(e) => {
												e.preventDefault();
												handleMenuToggle(menuKey);
											}}
											onKeyDown={(e) => {
												if (e.key === " " || e.key === "Enter") {
													e.preventDefault();
													handleMenuToggle(menuKey);
												} else if (e.key.length === 1) {
													e.preventDefault();
													if (openMenuKey !== menuKey) {
														handleMenuToggle(menuKey);
													}
													requestAnimationFrame(() => {
														const menu = document.getElementById(menuId);
														handleTypeahead(e, menu);
													});
												}
											}}
											type="button"
											tabIndex={0}
											aria-expanded={openMenuKey === menuKey}
											aria-controls={menuId}
											aria-haspopup="true"
											id={`${menuId}-button`}
										>
											{item.text}
											<FontAwesomeIcon
												icon={faChevronDown}
												className={`subnavbar-chevron ${
													openMenuKey === menuKey ? "subnavbar-chevron-open" : ""
												}`}
												aria-hidden="true"
											/>
											<span className="sr-only">
												{openMenuKey === menuKey ? "(expanded)" : "(collapsed)"}
											</span>
										</button>

										{/* Dropdown Items */}
										{openMenuKey === menuKey && (
											<div
												className="subnavbar-dropdown dropdown-menu show position-absolute mt-2 ms-3"
												id={menuId}
												role="menu"
												aria-labelledby={`${menuId}-button`}
												onKeyDownCapture={(e) => handleTypeahead(e)}
											>
												{item.dropDown.map((dropDownItem: NavLink, dIndex: number) => {
													const ddHref = buildHref(
														dropDownItem.href,
														dropDownItem.linkedFormSlug,
													);
													const normalizedDropDownHref = normalizePath(dropDownItem.href);

													const dropdownItemClass = `subnavbar-dropdown-item dropdown-item ${
														dropdownBestMatch &&
														normalizedDropDownHref === dropdownBestMatch
															? "subnavbar-dropdown-item-active"
															: ""
													}`;

													return (
														<Link
															key={dropDownItem.text}
															href={ddHref}
															ref={dIndex === 0 ? firstDropdownItemRef : undefined}
															className={dropdownItemClass}
															role="menuitem"
															data-search={dropDownItem.text}
															onClick={handleMenuClose}
															target={getLinkTarget(dropDownItem.isInternal)}
															onKeyDown={(e) => {
																if (e.key === "Escape") {
																	e.preventDefault();
																	handleMenuClose();
																	const button = document.getElementById(
																		`${menuId}-button`,
																	);
																	button?.focus();
																}
															}}
														>
															{dropDownItem.text}
														</Link>
													);
												})}
											</div>
										)}
									</>
										);
									})()
								) : (
									renderSingleLink(item)
								)}
							</div>
						);
					})}
				</div>
			</nav>
		</div>
	);
}
