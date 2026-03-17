"use client";

import { useCallback, useEffect, useMemo, useRef, useState, useTransition } from "react";
import Link from "next/link";
import Image from "next/image";
import "../../styles/NavbarClient.css";
import { faChevronDown, faChevronRight, faArrowLeft } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { usePathname, useRouter } from "next/navigation";
import {
	NavbarClientProps,
	ContentfulLink,
	DesktopMenuItem,
	MobileNavSection,
	MobileNavItem,
	MobileNavSubItem,
} from "@/types/navbar.types";
import { BREAKPOINTS, getLinkTarget, getSafeImageSrc } from "@/utils/commonHelper";
import { LANGUAGE_TO_LOCALE, SIZE, UITexts } from "@/utils/constants";
import { setLocaleAction } from "@/lib/locale";

//  CUSTOM HOOK - Focus trap to keep keyboard focus within active canvas/menu
const useFocusTrap = (isActive: boolean, containerRef: React.RefObject<HTMLDivElement | null>) => {
	useEffect(() => {
		if (!isActive || !containerRef.current) return;

		const container = containerRef.current;

		const getFocusableElements = () =>
			container.querySelectorAll<HTMLElement>(
				'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])',
			);

		const focusable = getFocusableElements();
		if (!focusable.length) return;

		const first = focusable[0];

		// Force focus into canvas
		first.focus();

		const handleKeyDown = (e: KeyboardEvent) => {
			if (e.key !== "Tab") return;

			const focusable = getFocusableElements();
			const first = focusable[0];
			const last = focusable[focusable.length - 1];

			if (e.shiftKey && document.activeElement === first) {
				e.preventDefault();
				last.focus();
			}

			if (!e.shiftKey && document.activeElement === last) {
				e.preventDefault();
				first.focus();
			}
		};

		container.addEventListener("keydown", handleKeyDown);

		return () => {
			container.removeEventListener("keydown", handleKeyDown);
		};
	}, [isActive, containerRef]);
};

export default function NavbarClient({ navData, locale }: Readonly<NavbarClientProps & { locale: string }>) {
	const data = navData.desktopNavData?.fields;
	const MobileNavData = navData?.MobileNavData;

	// Extract header images
	const headerImageUrl = data?.headerImg[0]?.fields?.file?.url;

	// Map desktop menu items for the main navigation bar
	const desktopMenuItems: DesktopMenuItem[] =
		data?.headerLinks?.map((item) => {
			return {
				title: item?.fields?.title || "",
				href: item?.fields?.url?.trim() || "#",
			};
		}) || [];

	// Get search configuration
	const searchData = data?.headerForm?.[0]?.fields;

	// Extract available languages
	const languages: string[] = data?.headerLanguages.map((lang: string) => lang) || [];

	// Map login options for dropdown menu
	const loginOptions = data?.loginLinks?.map((option: ContentfulLink) => {
		return {
			text: option?.fields?.title,
			href: option?.fields?.url?.trim(),
			isInternal: option?.fields?.isInternal,
		};
	});

	// Get button configurations
	const [findDentistEntry, loginEntry] = data?.headerButton ?? [];
	const findDentist = findDentistEntry?.fields;
	const loginButton = loginEntry?.fields;
	const showHeaderButtonInMobile = findDentist?.showButtonInMobileView ?? true;

	// extract icon urls
	const [search, globe, user, hamburger] = data?.icons ?? [];
	const searchIcon = search?.fields?.file?.url ?? "";
	const globeIcon = globe?.fields?.file?.url ?? "";
	const userIcon = user?.fields?.file?.url ?? "";
	const hamBurgerIcon = hamburger?.fields?.file?.url ?? "";

	// State management for UI interactions
	const [mobileOpen, setMobileOpen] = useState<boolean>(false);
	const [showLangDropdown, setShowLangDropdown] = useState<boolean>(false);
	const [showLoginDropdown, setShowLoginDropdown] = useState<boolean>(false);
	const [showMobileLoginDropdown, setShowMobileLoginDropdown] = useState<boolean>(false);
	const [showMobileLangDropdown, setShowMobileLangDropdown] = useState<boolean>(false);
	const [showSubmenuMobileLoginDropdown, setShowSubmenuMobileLoginDropdown] = useState<boolean>(false);
	const [showSubmenuMobileLangDropdown, setShowSubmenuMobileLangDropdown] = useState<boolean>(false);
	const [currentView, setCurrentView] = useState<"main" | "submenu">("main");
	const [selectedSection, setSelectedSection] = useState<MobileNavSection | null>(null);
	const [openDropdownBySection, setOpenDropdownBySection] = useState<Record<string, number | null>>({});
	const [searchKeyword, setSearchKeyword] = useState<string>("");
	const [mobileSearchKeyword, setMobileSearchKeyword] = useState<string>("");
	const router = useRouter();
	const pathname = usePathname();

	// Refs to detect clicks outside dropdowns
	const langDropdownContainerRef = useRef<HTMLDivElement>(null);
	const loginDropdownContainerRef = useRef<HTMLDivElement>(null);
	const mobileLoginDropdownRef = useRef<HTMLDivElement>(null);
	const mobileLangDropdownRef = useRef<HTMLDivElement>(null);
	const submenuMobileLoginDropdownRef = useRef<HTMLDivElement>(null);
	const submenuMobileLangDropdownRef = useRef<HTMLDivElement>(null);
	const mobileMenuRef = useRef<HTMLDivElement>(null);
	const submenuCanvasRef = useRef<HTMLDivElement>(null);
	const scrollLockRef = useRef(0);
	const typeaheadStateRef = useRef<
		Record<
			string,
			{
				buffer: string;
				timeoutId: ReturnType<typeof globalThis.setTimeout> | null;
			}
		>
	>({});

	useFocusTrap(mobileOpen && currentView === "main", mobileMenuRef);

	useFocusTrap(mobileOpen && currentView === "submenu", submenuCanvasRef);

	useEffect(() => {
		const container = langDropdownContainerRef.current;

		const handleClickOutside = (event: MouseEvent) => {
			const target = event.target as Node;
			if (container && !container.contains(target)) {
				setShowLangDropdown(false);
			}
		};

		const handleFocusOut = () => {
			if (container && !container.contains(document.activeElement)) {
				setShowLangDropdown(false);
			}
		};

		if (showLangDropdown && container) {
			document.addEventListener("click", handleClickOutside);

			container.addEventListener("focusout", handleFocusOut);

			return () => {
				document.removeEventListener("click", handleClickOutside);
				container.removeEventListener("focusout", handleFocusOut);
			};
		}
	}, [showLangDropdown]);

	useEffect(() => {
		const handleClickOutside = (event: MouseEvent) => {
			if (mobileLoginDropdownRef.current && !mobileLoginDropdownRef.current.contains(event.target as Node)) {
				setShowMobileLoginDropdown(false);
			}
		};

		if (showMobileLoginDropdown) {
			document.addEventListener("click", handleClickOutside);
		}

		return () => {
			document.removeEventListener("click", handleClickOutside);
		};
	}, [showMobileLoginDropdown]);

	useEffect(() => {
		const handleClickOutside = (event: MouseEvent) => {
			if (mobileLangDropdownRef.current && !mobileLangDropdownRef.current.contains(event.target as Node)) {
				setShowMobileLangDropdown(false);
			}
		};

		if (showMobileLangDropdown) {
			const timeoutId = setTimeout(() => {
				document.addEventListener("click", handleClickOutside);
			}, 0);

			return () => {
				clearTimeout(timeoutId);
				document.removeEventListener("click", handleClickOutside);
			};
		}
	}, [showMobileLangDropdown]);

	useEffect(() => {
		const handleClickOutside = (event: MouseEvent) => {
			if (
				submenuMobileLoginDropdownRef.current &&
				!submenuMobileLoginDropdownRef.current.contains(event.target as Node)
			) {
				setShowSubmenuMobileLoginDropdown(false);
			}
		};

		if (showSubmenuMobileLoginDropdown) {
			document.addEventListener("click", handleClickOutside);
		}

		return () => {
			document.removeEventListener("click", handleClickOutside);
		};
	}, [showSubmenuMobileLoginDropdown]);

	useEffect(() => {
		const handleClickOutside = (event: MouseEvent) => {
			if (
				submenuMobileLangDropdownRef.current &&
				!submenuMobileLangDropdownRef.current.contains(event.target as Node)
			) {
				setShowSubmenuMobileLangDropdown(false);
			}
		};

		if (showSubmenuMobileLangDropdown) {
			const timeoutId = setTimeout(() => {
				document.addEventListener("click", handleClickOutside);
			}, 0);

			return () => {
				clearTimeout(timeoutId);
				document.removeEventListener("click", handleClickOutside);
			};
		}
	}, [showSubmenuMobileLangDropdown]);

	useEffect(() => {
		const root = document.documentElement;
		const body = document.body;
		const footer = document.querySelector("footer");

		if (mobileOpen) {
			scrollLockRef.current = window.scrollY;
			root.classList.add("nav-scroll-lock");
			body.classList.add("nav-scroll-lock");
			// Also set overflow to hidden so tests using jsdom can observe the lock
			body.style.overflow = "hidden";
			body.style.top = `-${scrollLockRef.current}px`;
			if (footer) {
				footer.setAttribute("inert", "");
			}
		} else {
			root.classList.remove("nav-scroll-lock");
			body.classList.remove("nav-scroll-lock");
			body.style.top = "";
			body.style.overflow = "";
			window.scrollTo(0, scrollLockRef.current);
			if (footer) {
				footer.removeAttribute("inert");
			}
		}

		return () => {
			root.classList.remove("nav-scroll-lock");
			body.classList.remove("nav-scroll-lock");
			body.style.top = "";
			body.style.overflow = "";
			window.scrollTo(0, scrollLockRef.current);
			if (footer) {
				footer.removeAttribute("inert");
			}
		};
	}, [mobileOpen]);

	useEffect(() => {
		const handleClickOutside = (event: MouseEvent) => {
			if (
				loginDropdownContainerRef.current &&
				!loginDropdownContainerRef.current.contains(event.target as Node)
			) {
				setShowLoginDropdown(false);
			}
		};

		if (showLoginDropdown) {
			document.addEventListener("click", handleClickOutside);
		}

		return () => {
			document.removeEventListener("click", handleClickOutside);
		};
	}, [showLoginDropdown]);

	useEffect(() => {
		const handleResize = () => {
			if (window.innerWidth >= BREAKPOINTS.lg && mobileOpen) {
				setMobileOpen(false);
				setShowMobileLoginDropdown(false);
				setShowMobileLangDropdown(false);
				setShowSubmenuMobileLoginDropdown(false);
				setShowSubmenuMobileLangDropdown(false);
				setCurrentView("main");
				setSelectedSection(null);
			}
		};

		window.addEventListener("resize", handleResize);

		return () => {
			window.removeEventListener("resize", handleResize);
		};
	}, [mobileOpen]);

	// to open submenu directly if only one navigation section exists
	useEffect(() => {
		if (mobileOpen && navigationSections.length === 1) {
			setSelectedSection(navigationSections[0]);
			setCurrentView("submenu");
		}
	}, [mobileOpen]);

	const [isPending, startTransition] = useTransition();

	const currentLangName = languages.find((lang) => LANGUAGE_TO_LOCALE[lang] === locale) || languages[0];

	const handleLangSelect = (selectedLang: string, event?: React.MouseEvent) => {
		if (event) {
			event.stopPropagation();
		}

		if (selectedLang === currentLangName) {
			setShowLangDropdown(false);
			setShowMobileLangDropdown(false);
			setShowSubmenuMobileLangDropdown(false);
			return;
		}

		const newLocale = LANGUAGE_TO_LOCALE[selectedLang] ?? LANGUAGE_TO_LOCALE.English;

		setShowLangDropdown(false);
		setShowMobileLangDropdown(false);
		setShowSubmenuMobileLangDropdown(false);

		startTransition(async () => {
			await setLocaleAction(newLocale);
			router.refresh();
		});
	};

	const closeAllMobileDropdowns = (): void => {
		setShowMobileLangDropdown(false);
		setShowMobileLoginDropdown(false);
		setShowSubmenuMobileLangDropdown(false);
		setShowSubmenuMobileLoginDropdown(false);
	};

	const toggleMobile = (): void => {
		closeAllMobileDropdowns();
		setMobileOpen(!mobileOpen);
		if (mobileOpen) {
			setCurrentView("main");
			setSelectedSection(null);
		}
	};

	const toggleLangDropdown = (): void => {
		setShowLangDropdown(!showLangDropdown);
	};

	const toggleMobileLangDropdown = (): void => {
		closeAllMobileDropdowns();
		setShowMobileLangDropdown(!showMobileLangDropdown);
	};

	const toggleLoginDropdown = (): void => {
		setShowLoginDropdown(!showLoginDropdown);
	};

	const toggleMobileLoginDropdown = (): void => {
		closeAllMobileDropdowns();
		setShowMobileLoginDropdown(!showMobileLoginDropdown);
	};

	const toggleSubmenuMobileLangDropdown = (): void => {
		closeAllMobileDropdowns();
		setShowSubmenuMobileLangDropdown(!showSubmenuMobileLangDropdown);
	};

	const toggleSubmenuMobileLoginDropdown = (): void => {
		closeAllMobileDropdowns();
		setShowSubmenuMobileLoginDropdown(!showSubmenuMobileLoginDropdown);
	};

	const handleSectionClick = (section: MobileNavSection): void => {
		closeAllMobileDropdowns();
		setSelectedSection(section);
		setCurrentView("submenu");
		setOpenDropdownBySection({});
	};

	const handleBackClick = (): void => {
		closeAllMobileDropdowns();
		setCurrentView("main");
		setSelectedSection(null);
		setOpenDropdownBySection({});
	};

	const normalizePath = (path?: string | null): string => {
		if (!path) return "";
		let normalized = path;
		while (normalized.length > 1 && normalized.endsWith("/")) {
			normalized = normalized.slice(0, -1);
		}
		return normalized;
	};

	const isExactPath = useCallback(
		(href?: string | null): boolean => {
			if (!href) return false;
			const normalizedHref = normalizePath(href);
			const normalizedPath = normalizePath(pathname);
			return normalizedPath === normalizedHref;
		},
		[pathname],
	);

	const isPathActive = useCallback(
		(href?: string | null): boolean => {
			if (!href) return false;
			const normalizedHref = normalizePath(href);
			const normalizedPath = normalizePath(pathname);

			if (normalizedPath === normalizedHref) return true;
			return normalizedHref !== "" && normalizedPath.startsWith(`${normalizedHref}/`);
		},
		[pathname],
	);

	const getMobileSectionClassName = (section: MobileNavSection): string => {
		const baseClass = "mobile-menu-item";
		const firstItemHref = section?.items?.[0]?.href;

		if (firstItemHref && isPathActive(firstItemHref)) {
			return `${baseClass} mobile-active`;
		}

		return baseClass;
	};

	const sectionKey = selectedSection?.title ?? selectedSection?.items?.[0]?.href ?? "submenu-section";

	const autoOpenDropdownIndex = useMemo(() => {
		if (currentView !== "submenu" || !selectedSection) return null;
		const activeDropdownIndex = selectedSection.items.findIndex((item) =>
			item.dropDown?.some((sub) => isPathActive(sub.href)),
		);
		return activeDropdownIndex >= 0 ? activeDropdownIndex : null;
	}, [currentView, selectedSection, isPathActive]);

	const manualOpenDropdownIndex = useMemo(() => {
		if (!sectionKey) return null;
		return openDropdownBySection[sectionKey] ?? null;
	}, [openDropdownBySection, sectionKey]);

	const openDropdownIndex = manualOpenDropdownIndex ?? autoOpenDropdownIndex;

	// Toggle dropdown in submenu view
	const toggleSubmenuDropdown = (index: number): void => {
		if (!sectionKey) return;
		setOpenDropdownBySection((prev) => ({
			...prev,
			[sectionKey]: prev[sectionKey] === index ? null : index,
		}));
	};

	const focusTypeaheadMatch = (typedKey: string, key: string, root?: HTMLElement | null): boolean => {
		if (typedKey.length !== 1 || !root) return false;
		const scope = root;
		const items = Array.from(scope.querySelectorAll<HTMLElement>("[data-search]"));
		if (items.length === 0) return false;

		const state = typeaheadStateRef.current[key] ?? {
			buffer: "",
			timeoutId: null,
		};

		state.buffer = `${state.buffer}${typedKey.toLowerCase()}`;
		if (state.timeoutId) {
			globalThis.clearTimeout(state.timeoutId);
		}
		state.timeoutId = globalThis.setTimeout(() => {
			typeaheadStateRef.current[key] = { buffer: "", timeoutId: null };
		}, 500);
		typeaheadStateRef.current[key] = state;

		const match = items.find((item) => {
			const text = (item.dataset.search ?? item.textContent ?? "").trim().toLowerCase();
			return text.startsWith(state.buffer);
		});
		if (match) {
			match.focus();
			return true;
		}
		return false;
	};

	const handleMenuTypeahead = (e: React.KeyboardEvent, key: string, root?: HTMLElement | null): void => {
		if (focusTypeaheadMatch(e.key, key, root ?? (e.currentTarget as HTMLElement))) {
			e.preventDefault();
		}
	};

	const sanitizeSearchTerm = (value: string): string => {
		const normalizedValue = value.replaceAll("+", " ").replaceAll(/\s+/g, " ").trim();

		return normalizedValue
			.replace(/^(?:https?|htts?):\/\//i, "")
			.replace(/^www\./i, "")
			.replace(/\/+$/, "")
			.trim();
	};

	// Handle desktop search
	const handleDesktopSearch = (
		e: React.SyntheticEvent<HTMLFormElement> | React.KeyboardEvent<HTMLInputElement>,
	): void => {
		e.preventDefault();
		const sanitizedKeyword = sanitizeSearchTerm(searchKeyword);
		if (sanitizedKeyword) {
			const encodedQuery = encodeURIComponent(sanitizedKeyword).replaceAll("%20", "+");
			router.push(`/search?q=${encodedQuery}`);
			setSearchKeyword("");
		}
	};

	// Handle mobile search
	const handleMobileSearch = (
		e: React.SyntheticEvent<HTMLFormElement> | React.KeyboardEvent<HTMLInputElement>,
	): void => {
		e.preventDefault();
		const sanitizedKeyword = sanitizeSearchTerm(mobileSearchKeyword);
		if (sanitizedKeyword) {
			const encodedQuery = encodeURIComponent(sanitizedKeyword).replaceAll("%20", "+");
			router.push(`/search?q=${encodedQuery}`);
			setMobileOpen(false);
			setMobileSearchKeyword("");
		}
	};

	// Convert MobileNavData object to array for rendering (preserves Contentful order)
	const navigationSections = Object.values(MobileNavData ?? {}).filter(Boolean);

	const isSubmenuItemActive = (item: MobileNavItem): boolean => {
		if (item.dropDown?.length) {
			if (item.href && isExactPath(item.href)) return true;
			return item.dropDown.some((sub) => isPathActive(sub.href));
		}

		return isExactPath(item.href);
	};

	return (
		<>
			<div>
				{/* Top notification banner - desktop only */}
				<div className=" text-dark w-100  container-xxl">
					{/* Language Selector */}
					<div className="d-none d-lg-flex notification-banner justify-content-between align-items-center px-md-3">
						<div className="dropdown d-none d-lg-block  " ref={langDropdownContainerRef}>
							<button
								className="border-0 bg-transparent d-flex align-items-center header-dropdown"
								type="button"
								onClick={toggleLangDropdown}
								onKeyDown={(e) => {
									if (showLangDropdown) {
										handleMenuTypeahead(e, UITexts.desktopLang, langDropdownContainerRef.current);
									} else if (e.key.length === 1) {
										e.preventDefault();
										setShowLangDropdown(true);
										requestAnimationFrame(() => {
											focusTypeaheadMatch(
												e.key,
												UITexts.desktopLang,
												langDropdownContainerRef.current,
											);
										});
									}
								}}
								aria-expanded={showLangDropdown}
								aria-haspopup="true"
								aria-controls={UITexts.langDropdownMenu}
								aria-label={`${UITexts.languageSelection} ${currentLangName}`}
							>
								{globeIcon && (
									<Image
										src={getSafeImageSrc(globeIcon)}
										alt={UITexts.icon}
										width={SIZE.twenty}
										height={SIZE.twenty}
										className="me-1"
									/>
								)}
								<div className="d-flex justify-content-between align-items-center">
									<span className="pe-1 banner-text text-heading-primary">{currentLangName}</span>
									<FontAwesomeIcon
										icon={faChevronDown}
										className={`chevron-small chevron-transition ${showLangDropdown ? "chevron-rotate" : ""}`}
										aria-hidden="true"
									/>
								</div>
							</button>
							<ul
								className={`dropdown-menu ${showLangDropdown ? "show" : ""} ms-2 dropdown-menu-start dropdown-style`}
								id={UITexts.langDropdownMenuId}
								aria-label={UITexts.languageOptions}
								onKeyDownCapture={(e) =>
									handleMenuTypeahead(e, UITexts.desktopLang, langDropdownContainerRef.current)
								}
							>
								{languages.map((language: string) => (
									<li key={language} id={`lang-${language}`}>
										<button
											//   className="dropdown-item py-0 text-body nav-dropdown-item"
											className={`dropdown-item text-body nav-dropdown-item ${
												currentLangName === language ? "active" : ""
											}`}
											disabled={isPending}
											data-search={language}
											onClick={(e) => handleLangSelect(language, e)}
											role="menuitem"
										>
											{language}
										</button>
									</li>
								))}
							</ul>
						</div>

						{/* Desktop Login button */}
						<div className="dropdown d-none d-lg-block " ref={loginDropdownContainerRef}>
							<button
								className=" border-0 bg-transparent d-flex align-items-center header-dropdown"
								onClick={toggleLoginDropdown}
								onKeyDown={(e) => {
									if (showLoginDropdown) {
										handleMenuTypeahead(e, UITexts.desktopLogin, loginDropdownContainerRef.current);
									} else if (e.key.length === 1) {
										toggleLoginDropdown();
										requestAnimationFrame(() =>
											handleMenuTypeahead(
												e,
												UITexts.desktopLogin,
												loginDropdownContainerRef.current,
											),
										);
									}
								}}
								aria-expanded={showLoginDropdown}
								aria-haspopup="true"
								aria-controls={UITexts.loginDropdownMenu}
							>
								{userIcon && (
									<Image
										src={getSafeImageSrc(userIcon)}
										alt={UITexts.icon}
										width={SIZE.twenty}
										height={SIZE.twenty}
										className="me-1"
									/>
								)}
								<div className="d-flex justify-content-between align-items-center">
									<span className="pe-1 banner-text text-heading-primary">{loginButton?.title}</span>
									<FontAwesomeIcon
										icon={faChevronDown}
										className={`chevron-small chevron-transition ${
											showLoginDropdown ? "chevron-rotate" : ""
										}`}
										aria-hidden="true"
									/>
								</div>
							</button>
							{showLoginDropdown && (
								<div
									className="dropdown-menu show dropdown-menu-end login-dropdown dropdown-style"
									id={UITexts.langDropdownMenuId}
									role="menu"
									aria-label={UITexts.loginOptions}
									onKeyDownCapture={(e) =>
										handleMenuTypeahead(e, UITexts.desktopLogin, loginDropdownContainerRef.current)
									}
								>
									{loginOptions?.map((option) => (
										<Link
											key={option.text}
											href={option.href}
											target={getLinkTarget(option.isInternal)}
											className="dropdown-item text-body nav-dropdown-item"
											id={`login-${option.text}`}
											data-search={option.text}
											onClick={toggleLoginDropdown}
											role="menuitem"
										>
											{option.text}
										</Link>
									))}
								</div>
							)}
						</div>
					</div>
				</div>

				{/* Main navigation bar */}
				<nav className=" py-3  bg-nav" aria-label={UITexts.mainNavigation} aria-hidden={mobileOpen}>
					<div className="w-100 container-xxl">
						<div className="px-md-3 d-flex justify-content-between">
							{/* Logo and desktop menu items */}
							<div className="d-flex desktop-logo align-items-center">
								<Link href="/" className="navbar-brand">
									{/* Desktop logo */}
									<Image
										src={getSafeImageSrc(headerImageUrl)}
										alt={UITexts.libertyDentalPlanLogo}
										width={SIZE.oneHundredAndSixtyNine}
										height={SIZE.thirtySix}
										className="navbar-logo me-lg-3"
									/>
								</Link>

								{/* Desktop menu items*/}
								<ul className="navbar-nav d-none d-lg-flex flex-row align-items-center gap-1">
									{desktopMenuItems.map((item) => (
										<li className={`px-1 align-items-center d-flex `} key={item?.title}>
											<Link
												href={item.href}
												className={`nav-item  text-white text-nowrap`}
												aria-current={pathname.startsWith(item.href) ? "page" : undefined}
											>
												<span
													className={` ${
														pathname.startsWith(item.href) ? "curr-persona" : ""
													} nav-text`}
												>
													{item?.title}
												</span>
											</Link>
										</li>
									))}
								</ul>
							</div>

							{/* Right side: search bar, find dentist button, and mobile menu toggle */}

							<div className="d-flex d-lg-flex align-items-center gap-2 gap-md-1 flex-nowrap flex-row">
								{/* Desktop search bar */}
								{searchData && (
									<form
										onSubmit={handleDesktopSearch}
										role="search"
										aria-label={UITexts.siteSearch}
										className="d-none d-lg-flex align-items-center bg-white ps-1 me-2 shadow-sm rounded-pill desktop-search"
									>
										<input
											type="text"
											value={searchKeyword}
											onChange={(e) => setSearchKeyword(e.target.value)}
											onKeyDown={(e) => e.key === "Enter" && handleDesktopSearch(e)}
											className="form-control border-0 bg-white desktop-search-input"
											placeholder={searchData?.placeholder}
											aria-label={UITexts.searchWebsite}
										/>

										<button
											type="submit"
											className="btn border-0 bg-transparent p-0 me-3"
											aria-label={UITexts.search}
										>
											{searchIcon && (
												<Image
													src={getSafeImageSrc(searchIcon)}
													alt={UITexts.icon}
													width={SIZE.twenty}
													height={SIZE.twenty}
												/>
											)}
										</button>
									</form>
								)}

								{/* show button in mobile */}
								{findDentist?.link?.[0] && (
									<Link
										href={findDentist.link[0]?.fields?.url}
										target={getLinkTarget(findDentist.link[0]?.fields?.isInternal)}
										className={`fw-semibold text-white bg-primary rounded-5 px-md-3 px-2 fd-btn app-btn text-nowrap text-center d-flex align-items-center justify-content-center ${
											showHeaderButtonInMobile ? "d-flex" : "d-none d-lg-flex"
										}`}
										aria-label={UITexts.findDentistNearYou}
									>
										{findDentist?.title}
									</Link>
								)}
								{/* Mobile menu hamburger button */}
								<button
									className="btn d-lg-none d-flex align-items-center flex-nowrap p-2 hamburger-menu-btn"
									onClick={toggleMobile}
									aria-label={UITexts.openNavigationMenu}
									aria-expanded={mobileOpen}
									aria-controls={UITexts.mobileMenu}
									data-bs-toggle={UITexts.tooltip}
									data-bs-placement={UITexts.bottom}
									data-bs-title={UITexts.openNavigationMenu}
									title={UITexts.openNavigationMenu}
								>
									{hamBurgerIcon && (
										<Image
											src={getSafeImageSrc(hamBurgerIcon)}
											alt={UITexts.icon}
											width={SIZE.twentyFour}
											height={SIZE.twentyFour}
										/>
									)}
								</button>
							</div>
						</div>
					</div>
				</nav>
			</div>

			{/* Mobile menu offcanvas */}
			<div
				ref={mobileMenuRef}
				className={`offcanvas offcanvas-end mobile-offcanvas w-100 ${mobileOpen ? "show" : ""}`}
				id={UITexts.mobileMenuId}
				aria-modal="true"
				aria-label={UITexts.mobileNavigationMenu}
			>
				{/* Mobile drawer header with logo and close button */}
				<div className="offcanvas-header bg-nav">
					<Link href="/" className="navbar-brand" onClick={toggleMobile}>
						<Image
							src={getSafeImageSrc(headerImageUrl)}
							alt={UITexts.logo}
							width={SIZE.oneHundredAndFourty}
							height={SIZE.thirtyTwo}
						/>
					</Link>
					<button
						type="button"
						className="btn-close btn-close-white me-1"
						onClick={toggleMobile}
						aria-label={UITexts.closeNavigationMenu}
						data-bs-toggle={UITexts.tooltip}
						data-bs-placement={UITexts.bottom}
						data-bs-title={UITexts.closeNavigationMenu}
						title={UITexts.closeNavigationMenu}
					></button>
				</div>

				{/* Mobile drawer content - MAIN VIEW */}
				<div>
					{/* Mobile search bar - only shown in main view */}
					{searchData && (
						<div className="mb-1 px-3 pt-3">
							<form
								onSubmit={handleMobileSearch}
								className="d-flex align-items-center bg-white px-3 py-2 mobile-search-bar border border-dark rounded-pill mobile-search-bar-input"
							>
								<button
									type="submit"
									className="btn border-0 bg-transparent p-0 me-2"
									aria-label={UITexts.search}
								>
									{searchIcon && (
										<Image
											src={getSafeImageSrc(searchIcon)}
											alt={UITexts.icon}
											width={SIZE.twenty}
											height={SIZE.twenty}
										/>
									)}
								</button>

								<input
									type="text"
									value={mobileSearchKeyword}
									onChange={(e) => setMobileSearchKeyword(e.target.value)}
									onKeyDown={(e) => e.key === "Enter" && handleMobileSearch(e)}
									className="form-control border-0 bg-white shadow-none mobile-search-input"
									placeholder={searchData?.placeholder}
									aria-label={UITexts.searchWebsite}
								/>
							</form>
						</div>
					)}
				</div>

				<div className="offcanvas-body bg-white px-3 d-flex flex-column mobile-offcanvas-body">
					<div>
						{/* Mobile navigation sections - MAIN VIEW */}
						<nav aria-label={UITexts.mobileMenuItems}>
							<div>
								{navigationSections.map((section: MobileNavSection, index: number) => {
									return (
										<div key={index || section.title} className="border-bottom">
											{/* Button to open submenu canvas */}
											<button
												className="d-flex justify-content-between align-items-center w-100 bg-transparent border-0 py-3 mobile-menu-item "
												onClick={() => handleSectionClick(section)}
												aria-label={`${section.title}${UITexts.clickToViewSubmenu}`}
											>
												<span className={getMobileSectionClassName(section)}>
													{section.title}
												</span>
												<FontAwesomeIcon
													icon={faChevronRight}
													className="chevron-rotate-right"
													aria-hidden="true"
												/>
											</button>
										</div>
									);
								})}
							</div>
						</nav>
					</div>

					{/* Primary action button for mobile - MAIN VIEW */}
					<div>
						{findDentist?.link?.[0] && (
							<Link
								onClick={toggleMobile}
								className="btn w-100 mb-3 fw-semibold rounded-pill mobile-find-dentist-btn d-block mt-4 app-btn"
								href={findDentist.link[0]?.fields?.url}
								target={getLinkTarget(findDentist.link[0]?.fields?.isInternal)}
								tabIndex={mobileOpen ? 0 : -1}
								aria-hidden={!mobileOpen}
							>
								{findDentist?.title}
							</Link>
						)}
					</div>
					{/* mobile language and login dropdowns  */}
					<div className="d-flex justify-content-between py-3">
						<div ref={mobileLoginDropdownRef} className="position-relative dropdown-container">
							<button
								className="position-relative dropdown-container"
								onClick={toggleMobileLoginDropdown}
								onKeyDown={(e) => {
									if (showMobileLoginDropdown) {
										handleMenuTypeahead(e, UITexts.mobileLogin, mobileLoginDropdownRef.current);
									} else if (e.key.length === 1) {
										toggleMobileLoginDropdown();
										requestAnimationFrame(() =>
											handleMenuTypeahead(e, UITexts.mobileLogin, mobileLoginDropdownRef.current),
										);
									}
								}}
								aria-expanded={showMobileLoginDropdown}
								aria-controls={UITexts.mobileLoginDropdown}
								aria-label={UITexts.loginOptions}
							>
								<div className="d-flex justify-content-center align-items-center mobile-lang-login-btn">
									{userIcon && (
										<Image
											src={getSafeImageSrc(userIcon)}
											alt={UITexts.icon}
											width={SIZE.twenty}
											height={SIZE.twenty}
											className="me-1"
										/>
									)}
									<span className="mobile-btn-text">{loginButton?.title}</span>
									<FontAwesomeIcon
										icon={faChevronDown}
										className={`ms-1 mobile-chevron-small chevron-transition ${
											showMobileLoginDropdown ? "chevron-rotate" : ""
										}`}
										aria-hidden="true"
									/>
								</div>

								<ul
									className={`dropdown-menu mobile-dropdown-menu dropdown-style ${
										showMobileLoginDropdown ? "show" : ""
									} ms-3 `}
									id={UITexts.mobileLoginDropdownId}
									aria-label={UITexts.loginOptions}
									onKeyDownCapture={(e) =>
										handleMenuTypeahead(e, UITexts.mobileLogin, mobileLoginDropdownRef.current)
									}
								>
									{loginOptions?.map((option) => (
										<li key={option.text}>
											<Link
												href={option.href}
												target={getLinkTarget(option.isInternal)}
												className="dropdown-item mobile-dropdown-item"
												data-search={option.text}
												onClick={() => {
													toggleMobileLoginDropdown();
													toggleMobile();
												}}
												role="menuitem"
											>
												{option.text}
											</Link>
										</li>
									))}
								</ul>
							</button>
						</div>
						<div className="position-relative dropdown-container " ref={langDropdownContainerRef}>
							<div className="position-relative dropdown-container" ref={mobileLangDropdownRef}>
								<button
									type="button"
									className="mobile-lang-login-btn d-flex justify-content-center align-items-center border-0 bg-transparent"
									onClick={toggleMobileLangDropdown}
									onKeyDown={(e) => {
										if (showMobileLangDropdown) {
											handleMenuTypeahead(e, UITexts.mobileLang, mobileLangDropdownRef.current);
										} else if (e.key.length === 1) {
											toggleMobileLangDropdown();
											requestAnimationFrame(() =>
												handleMenuTypeahead(
													e,
													UITexts.mobileLang,
													mobileLangDropdownRef.current,
												),
											);
										}
									}}
									aria-expanded={showMobileLangDropdown}
									aria-controls={UITexts.mobileLangDropdown}
								>
									{globeIcon && (
										<Image
											src={getSafeImageSrc(globeIcon)}
											alt={UITexts.icon}
											width={SIZE.twenty}
											height={SIZE.twenty}
											className="me-1 mobile-icon"
										/>
									)}

									<span className="mb-1 d-flex align-items-center">{currentLangName}</span>

									<FontAwesomeIcon
										icon={faChevronDown}
										className={`ms-1 mb-1 mobile-chevron-small chevron-transition ${
											showMobileLangDropdown ? "chevron-rotate" : ""
										}`}
										aria-hidden="true"
									/>
								</button>
							</div>

							{showMobileLangDropdown && (
								<ul
									className="dropdown-menu show position-absolute mobile-dropdown-menu w-100 login-dropdown dropdown-style"
									id={UITexts.mobileLangDropdownId}
									aria-label={UITexts.languageOptions}
									onKeyDownCapture={(e) =>
										handleMenuTypeahead(e, UITexts.mobileLang, mobileLangDropdownRef.current)
									}
								>
									{languages.map((language: string) => (
										<li key={language} role="none">
											<button
												type="button"
												className={`dropdown-item text-body nav-dropdown-item ${
													currentLangName === language ? "active" : ""
												}`}
												role="menuitem"
												data-search={language}
												onClick={(e) => handleLangSelect(language, e)}
											>
												{language}
											</button>
										</li>
									))}
								</ul>
							)}
						</div>
					</div>
				</div>
			</div>

			{/*Separate offcanvas for submenu view */}
			<div
				ref={submenuCanvasRef}
				className={`offcanvas offcanvas-end mobile-offcanvas mobile-submenu-canvas w-100 ${
					mobileOpen && currentView === "submenu" ? "show" : ""
				}`}
				id={UITexts.mobileSubmenuId}
				aria-modal="true"
				aria-label={`${selectedSection?.title}${UITexts.submenu}`}
				tabIndex={-1}
			>
				<div className="offcanvas-header bg-nav">
					<Link href="/" className="navbar-brand" onClick={toggleMobile}>
						<Image
							src={getSafeImageSrc(headerImageUrl)}
							alt={UITexts.logo}
							width={SIZE.oneHundredAndFourty}
							height={SIZE.thirtyTwo}
						/>
					</Link>

					<button
						type="button"
						className="btn-close btn-close-white me-1"
						onClick={toggleMobile}
						aria-label={UITexts.closeNavigationMenu}
						data-bs-toggle={UITexts.tooltip}
						data-bs-placement={UITexts.bottom}
						data-bs-title={UITexts.closeNavigationMenu}
						title={UITexts.closeNavigationMenu}
					/>
				</div>

				{/* Submenu header with back button */}
				{navigationSections.length > 1 && (
					<div className="offcanvas-header bg-subnav-heading">
						<button
							className="btn p-0 d-flex align-items-center"
							onClick={handleBackClick}
							aria-label={UITexts.backToMenu}
							tabIndex={0}
						>
							<FontAwesomeIcon icon={faArrowLeft} className="me-2" />
							<span className="fw-semibold text-body">{selectedSection?.title}</span>
						</button>
					</div>
				)}

				{/* Submenu body content */}
				<div className="offcanvas-body bg-white px-3 d-flex flex-column mobile-submenu-body" tabIndex={-1}>
					<nav aria-label={`${selectedSection?.title}${UITexts.submenuItems}`}>
						{/* Submenu items */}
						{selectedSection?.items.map((item: MobileNavItem, index: number) => {
							const isParentActive = isSubmenuItemActive(item);

							return (
								<div key={item.text} className="border-bottom">
									{item.dropDown ? (
										// Item with dropdown

										<>
											<button
												className="d-flex justify-content-between align-items-center w-100 bg-transparent border-0 py-3 mobile-menu-item"
												onClick={() => toggleSubmenuDropdown(index)}
												aria-expanded={openDropdownIndex === index}
												aria-controls={`submenu-dropdown-${index}`}
											>
												<span
													className={`mobile-menu-item ${
														isParentActive ? "mobile-active" : ""
													}`}
												>
													{item.text}
												</span>
												<FontAwesomeIcon
													icon={faChevronDown}
													className={`chevron-transition ${
														openDropdownIndex === index ? "chevron-rotate" : ""
													}`}
													aria-hidden="true"
												/>
											</button>
											{/* Dropdown content */}
											<div
												id={`submenu-dropdown-${index}`}
												className={`submenu-dropdown mobile-accordion-content ${
													openDropdownIndex === index ? "mobile-accordion-open" : ""
												}`}
												onKeyDownCapture={(e) => handleMenuTypeahead(e, `submenu-${index}`)}
											>
												<div
													className={`ps-2 pb-2 submenu-links ${
														(item.dropDown?.length ?? 0) > 6
															? "submenu-links-scrollable"
															: ""
													}`}
												>
													{item.dropDown.map(
														(subItem: MobileNavSubItem, subIndex: number) => (
															<div
																className="border-top "
																key={`${subItem.text}-${subIndex}`}
															>
																<Link
																	href={subItem?.href}
																	target={getLinkTarget(subItem?.isInternal)}
																	className={`d-block py-3 text-decoration-none mobile-submenu-link ${isPathActive(subItem?.href) ? "mobile-active" : ""}`}
																	onClick={toggleMobile}
																	aria-hidden={openDropdownIndex !== index}
																	tabIndex={openDropdownIndex === index ? 0 : -1}
																	data-search={subItem?.text}
																>
																	{subItem?.text}
																</Link>
															</div>
														),
													)}
												</div>
											</div>
										</>
									) : (
										// Simple link item without dropdown
										<Link
											href={item?.href || "#"}
											target={getLinkTarget(item?.isInternal)}
											className="d-flex justify-content-between align-items-center w-100 text-primary py-3 px-2 mobile-menu-item"
											onClick={toggleMobile}
										>
											<span
												className={`mobile-menu-item ${isParentActive ? "mobile-active" : ""}`}
											>
												{item.text}
											</span>
										</Link>
									)}
								</div>
							);
						})}
					</nav>
					{!showHeaderButtonInMobile && findDentist?.link?.[0] && (
						<div>
							<Link
								onClick={toggleMobile}
								className="btn w-100 mb-3 fw-semibold rounded-pill mobile-find-dentist-btn d-block mt-4 app-btn"
								href={findDentist.link[0]?.fields?.url}
								target={getLinkTarget(findDentist.link[0]?.fields?.isInternal)}
								tabIndex={mobileOpen ? 0 : -1}
								aria-hidden={!mobileOpen}
							>
								{findDentist?.title}
							</Link>
						</div>
					)}
					{!showHeaderButtonInMobile && findDentist?.link?.[0] && (
						<div className="d-flex justify-content-between py-3">
							<div ref={submenuMobileLoginDropdownRef} className="position-relative dropdown-container">
								<button
									className="position-relative dropdown-container"
									onClick={toggleSubmenuMobileLoginDropdown}
									onKeyDown={(e) => {
										if (showSubmenuMobileLoginDropdown) {
											handleMenuTypeahead(
												e,
												`${UITexts.mobileLogin}-submenu`,
												submenuMobileLoginDropdownRef.current,
											);
										} else if (e.key.length === 1) {
											toggleSubmenuMobileLoginDropdown();
											requestAnimationFrame(() =>
												handleMenuTypeahead(
													e,
													`${UITexts.mobileLogin}-submenu`,
													submenuMobileLoginDropdownRef.current,
												),
											);
										}
									}}
									aria-expanded={showSubmenuMobileLoginDropdown}
									aria-controls={`${UITexts.mobileLoginDropdownId}-submenu`}
									aria-label={UITexts.loginOptions}
								>
									<div className="d-flex justify-content-center align-items-center mobile-lang-login-btn">
										{userIcon && (
											<Image
												src={getSafeImageSrc(userIcon)}
												alt={UITexts.icon}
												width={SIZE.twenty}
												height={SIZE.twenty}
												className="me-1"
											/>
										)}
										<span className="mobile-btn-text">{loginButton?.title}</span>
										<FontAwesomeIcon
											icon={faChevronDown}
											className={`ms-1 mobile-chevron-small chevron-transition ${
												showSubmenuMobileLoginDropdown ? "chevron-rotate" : ""
											}`}
											aria-hidden="true"
										/>
									</div>

									<ul
										className={`dropdown-menu mobile-dropdown-menu dropdown-style ${
											showSubmenuMobileLoginDropdown ? "show" : ""
										} ms-3 `}
										id={`${UITexts.mobileLoginDropdownId}-submenu`}
										aria-label={UITexts.loginOptions}
										onKeyDownCapture={(e) =>
											handleMenuTypeahead(
												e,
												`${UITexts.mobileLogin}-submenu`,
												submenuMobileLoginDropdownRef.current,
											)
										}
									>
										{loginOptions?.map((option) => (
											<li key={`${option.text}-submenu`}>
												<Link
													href={option.href}
													target={getLinkTarget(option.isInternal)}
													className="dropdown-item mobile-dropdown-item"
													data-search={option.text}
													onClick={() => {
														toggleSubmenuMobileLoginDropdown();
														toggleMobile();
													}}
													role="menuitem"
												>
													{option.text}
												</Link>
											</li>
										))}
									</ul>
								</button>
							</div>
							<div className="position-relative dropdown-container ">
								<div
									className="position-relative dropdown-container"
									ref={submenuMobileLangDropdownRef}
								>
									<button
										type="button"
										className="mobile-lang-login-btn d-flex justify-content-center align-items-center border-0 bg-transparent"
										onClick={toggleSubmenuMobileLangDropdown}
										onKeyDown={(e) => {
											if (showSubmenuMobileLangDropdown) {
												handleMenuTypeahead(
													e,
													`${UITexts.mobileLang}-submenu`,
													submenuMobileLangDropdownRef.current,
												);
											} else if (e.key.length === 1) {
												toggleSubmenuMobileLangDropdown();
												requestAnimationFrame(() =>
													handleMenuTypeahead(
														e,
														`${UITexts.mobileLang}-submenu`,
														submenuMobileLangDropdownRef.current,
													),
												);
											}
										}}
										aria-expanded={showSubmenuMobileLangDropdown}
										aria-controls={`${UITexts.mobileLangDropdownId}-submenu`}
									>
										{globeIcon && (
											<Image
												src={getSafeImageSrc(globeIcon)}
												alt={UITexts.icon}
												width={SIZE.twenty}
												height={SIZE.twenty}
												className="me-1 mobile-icon"
											/>
										)}

										<span className="mb-1 d-flex align-items-center">{currentLangName}</span>

										<FontAwesomeIcon
											icon={faChevronDown}
											className={`ms-1 mb-1 mobile-chevron-small chevron-transition ${
												showSubmenuMobileLangDropdown ? "chevron-rotate" : ""
											}`}
											aria-hidden="true"
										/>
									</button>
								</div>

								{showSubmenuMobileLangDropdown && (
									<ul
										className="dropdown-menu show position-absolute mobile-dropdown-menu w-100 login-dropdown dropdown-style"
										id={`${UITexts.mobileLangDropdownId}-submenu`}
										aria-label={UITexts.languageOptions}
										onKeyDownCapture={(e) =>
											handleMenuTypeahead(
												e,
												`${UITexts.mobileLang}-submenu`,
												submenuMobileLangDropdownRef.current,
											)
										}
									>
										{languages.map((language: string) => (
											<li key={`${language}-submenu`} role="none">
												<button
													type="button"
													className={`dropdown-item text-body nav-dropdown-item ${
														currentLangName === language ? "active" : ""
													}`}
													role="menuitem"
													data-search={language}
													onClick={(e) => handleLangSelect(language, e)}
												>
													{language}
												</button>
											</li>
										))}
									</ul>
								)}
							</div>
						</div>
					)}
				</div>
			</div>
		</>
	);
}
