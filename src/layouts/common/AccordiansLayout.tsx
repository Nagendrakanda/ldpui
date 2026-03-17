"use client";

import "@/styles/SelectState.css";
import "@/styles/FaqLayout.css";
import { useState, useRef, useEffect, useMemo } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faChevronDown,
  faMagnifyingGlass,
} from "@fortawesome/free-solid-svg-icons";
import {
  documentToReactComponents,
  Options,
} from "@contentful/rich-text-react-renderer";
import { INLINES } from "@contentful/rich-text-types";
import Link from "next/link";
import { UITexts, SIZE } from "@/utils/constants";
import {
  getLinkTarget,
  getSafeImageSrc,
  isExternalLink,
} from "@/utils/commonHelper";
import Image from "next/image";
import { usePathname } from "next/navigation";
import type {
  AccordiansLayoutProps,
  Accordion,
  Action,
  Card,
} from "@/types/accordiansLayout.types";
import { getPdfUrl } from "@/utils/getPdfUrl";

const options: Options = {
  renderNode: {
    [INLINES.HYPERLINK]: (node, children) => {
      const url = node.data.uri;
      return (
        <Link
          href={url}
          target="_blank"
          rel={UITexts.noopenerNoreferrer}
          className="hyperlink-text"
        >
          {children}
        </Link>
      );
    },
  },
};

export default function AccordiansLayout({
  data,
}: Readonly<AccordiansLayoutProps>) {
  const [openAccordions, setOpenAccordions] = useState<number[]>([]);
  const [selectedState, setSelectedState] = useState<string>(
    UITexts.selectStateText,
  );
  const [showDropdown, setShowDropdown] = useState<boolean>(false);
  const [searchTerm, setSearchTerm] = useState<string>("");

  const buttonRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLUListElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const optionRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const typeaheadRef = useRef("");
  const typeaheadTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(
    null,
  );
  const pathname = usePathname();

  const constructFullPath = (url: string) => {
    const cleanPath = pathname.replace(/\/$/, "");
    const cleanUrl = url.replace(/^\//, "");
    return `${cleanPath}/${cleanUrl}`;
  };
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Node;

      if (
        buttonRef.current?.contains(target) ||
        menuRef.current?.contains(target)
      ) {
        return;
      }

      setShowDropdown(false);
    };

    document.addEventListener("click", handleClickOutside);
    return () => document.removeEventListener("click", handleClickOutside);
  }, []);

  const section = data?.sections?.[0]?.fields;
  const formFields = data?.forms?.[0]?.fields;

  function toggleAccordion(index: number) {
    setOpenAccordions((prev) => {
      if (prev.includes(index)) {
        return prev.filter((i) => i !== index);
      } else {
        return [...prev, index];
      }
    });
  }

  const toggleDropdown = () => setShowDropdown((prev) => !prev);
  const isPrintableKey = (
    key: string,
    altKey: boolean,
    ctrlKey: boolean,
    metaKey: boolean,
  ) => key.length === 1 && !altKey && !ctrlKey && !metaKey;

  const handleSelect = (state: string) => {
    setSelectedState(state);
    setShowDropdown(false);
  };

  const focusDropdownOption = (index: number, optionsLength: number) => {
    if (optionsLength <= 0) return;
    const clamped = Math.max(0, Math.min(index, optionsLength - 1));
    optionRefs.current[clamped]?.focus();
  };

  const handleDropdownTypeahead = (key: string) => {
    if (key?.length !== 1) return;
    typeaheadRef.current = `${typeaheadRef.current}${key.toLowerCase()}`;
    setShowDropdown(true);
    setSearchTerm(typeaheadRef.current);

    if (typeaheadTimeoutRef.current) {
      globalThis.clearTimeout(typeaheadTimeoutRef.current);
    }
    typeaheadTimeoutRef.current = globalThis.setTimeout(() => {
      typeaheadRef.current = "";
    }, 500);

    requestAnimationFrame(() => {
      searchInputRef.current?.focus();
      const end = typeaheadRef.current.length;
      searchInputRef.current?.setSelectionRange(end, end);
    });
  };

  const getIconUrl = (keyword: string) =>
    data?.icons?.find((icon) =>
      icon.fields.slug?.toLowerCase().includes(keyword),
    )?.fields.icon?.fields?.file?.url;

  const pdfIconUrl = getIconUrl("pdf");
  const linkIconUrl = getIconUrl("link");
  const plusIconUrl = getIconUrl("plus");
  const minusIconUrl = getIconUrl("minus");
  const externalLinkIconSrc = linkIconUrl ? getSafeImageSrc(linkIconUrl) : "";
  const isPdfFile = (fileName?: string): boolean =>
    fileName?.toLowerCase().endsWith(".pdf") ?? false;
  const getActionIconUrl = (actionFields: Action["fields"], keyword: string) =>
    actionFields?.icons?.find((icon) =>
      icon?.fields?.slug?.toLowerCase().includes(keyword),
    )?.fields?.icon?.fields?.file?.url;
  const getActionLeadingIconUrl = (actionFields: Action["fields"]) =>
    actionFields?.icons?.find((icon) => {
      const slug = icon?.fields?.slug?.toLowerCase() ?? "";
      return slug.length > 0 && !slug.includes("link");
    })?.fields?.icon?.fields?.file?.url;
  const resolveLeadingIconSrc = (
    actionFields: Action["fields"],
    isPdf: boolean,
  ): string => {
    const actionLeadingIconUrl = getActionLeadingIconUrl(actionFields);
    if (actionLeadingIconUrl) {
      return getSafeImageSrc(actionLeadingIconUrl);
    }
    if (isPdf && pdfIconUrl) {
      return getSafeImageSrc(pdfIconUrl);
    }
    return "";
  };
  const resolveTrailingExternalIconSrc = (
    actionFields: Action["fields"],
  ): string => {
    const actionExternalIconUrl = getActionIconUrl(actionFields, "link");
    if (actionExternalIconUrl) {
      return getSafeImageSrc(actionExternalIconUrl);
    }
    return externalLinkIconSrc;
  };
  const resolveActionHref = (actionFields: Action["fields"]): string => {
    const file = actionFields?.files?.fields?.file;
    const fileUrl = file?.url;
    const fileName = file?.fileName;
    const hasFileName = Boolean(fileName);

    if (fileUrl && hasFileName) {
      return getPdfUrl(fileName);
    }
    if (fileUrl) {
      return getSafeImageSrc(fileUrl);
    }
    return getSafeImageSrc(actionFields?.url);
  };

  const isExternalSiteAction = (
    url?: string,
    isInternal?: boolean,
    hasFile?: boolean,
  ): boolean => {
    if (hasFile) return false;
    if (isInternal === false) return true;
    if (!url) return false;
    const normalizedUrl = url.trim().toLowerCase();
    return (
      isExternalLink(normalizedUrl) ||
      normalizedUrl.startsWith("//") ||
      normalizedUrl.startsWith("www.")
    );
  };

  const noDocCard = data?.cards?.find(
    (card: Card) => card.fields?.slug === UITexts.noDocumentsSlug,
  );
  const noDocCardIcon =
    noDocCard?.fields?.icons?.[0]?.fields?.icon?.fields?.file?.url;
  // Get card data for selected state
  const getCardForState = (): Card | null => {
    if (selectedState === UITexts.selectStateText) return null;

    const stateName = selectedState.split("-")[0];

    return (
      data?.sections?.find(
        (card: Card) =>
          card.fields.title?.toLowerCase() === stateName.toLowerCase(),
      ) || null
    );
  };

  const selectedCard = getCardForState();

  const renderAccordionContent = (accordion: Accordion) => {
    const { description, cardContent, actions } = accordion.fields;

    return (
      <>
        {description && (
          <div className="mb-3 text-body">
            {documentToReactComponents(description, options)}
          </div>
        )}

        {/* Accordion uses cardContent for Texas */}
        {cardContent &&
          cardContent.length > 0 &&
          renderCardContent(cardContent)}

        {/* Normal accordions */}
        {(!cardContent || cardContent.length === 0) &&
          actions &&
          renderActionLinks(accordion)}
      </>
    );
  };

  const renderActionLinks = (accordion: Accordion) => {
    const actions = accordion.fields.actions;

    if (!actions || actions.length === 0) return null;

    const sortedActions = [...actions].sort((a, b) =>
      (a.fields?.title || "").localeCompare(b.fields?.title || "", undefined, {
        sensitivity: "base",
      }),
    );

    return sortedActions.map((action: Action, index: number) => {
      const actionFields = action.fields;

      if (actionFields.link && actionFields.link.length > 0) {
        const linkData = actionFields.link[0].fields;

        const url = linkData.url;

        if (!url) return null;

        return (
          <div key={`${actionFields.title}-${index}`}>
            <Link href={constructFullPath(url)}>
              <button
                className="btn btn-primary px-4 py-2 rounded-pill"
                aria-label={`Navigate to ${actionFields.title}`}
              >
                {actionFields.title}
              </button>
            </Link>
          </div>
        );
      }
      const file = actionFields?.files?.fields?.file;
      const fileUrl = file?.url;
      const url = actionFields.url;
      const fileName = file?.fileName;
      const isInternal = actionFields.isInternal ?? false;
      const isPdf = isPdfFile(fileName);
      const isExternalSiteLink = isExternalSiteAction(
        url,
        isInternal,
        Boolean(fileUrl),
      );
      const leadingIconSrc = resolveLeadingIconSrc(actionFields, isPdf);
      const trailingExternalIconSrc =
        resolveTrailingExternalIconSrc(actionFields);
      const href = resolveActionHref(actionFields);

      return (
        <div
          key={`${actionFields.title}-${index}`}
          className={index == 0 ? "pb-3" : "action-link-item"}
        >
          <Link
            href={href}
            target={getLinkTarget(isInternal)}
            rel={isInternal ? "" : UITexts.noopenerNoreferrer}
            className={`text-decoration-underline text-primary d-flex align-items-center action-link ${isExternalSiteLink && trailingExternalIconSrc ? "justify-content-between justify-content-md-start" : ""}`}
            aria-label={`${actionFields.title}${isInternal ? "" : "(opens in new tab)"}`}
          >
            <div className="d-flex align-items-center">
              {leadingIconSrc && (
                <Image
                  src={leadingIconSrc}
                  alt={UITexts.pdf}
                  width={SIZE.thirtySix}
                  height={SIZE.thirtySix}
                  className="me-2"
                />
              )}
              <span className="text-primary fs-18">{actionFields.title}</span>
            </div>
            {isExternalSiteLink && trailingExternalIconSrc && (
              <Image
                src={trailingExternalIconSrc}
                alt={UITexts.externalIconAlt}
                width={SIZE.twenty}
                height={SIZE.twenty}
                className="ms-2"
              />
            )}
          </Link>
        </div>
      );
    });
  };
  const renderCardContent = (cardContent: Card[]) => {
    return cardContent.map((card: Card, index: number) => (
      <div key={`${card.fields.title}-${index}`}>
        {/* Card title */}
        <p className="customh6 fw-semibold card-title mb-3">{card.fields.title}</p>

        {/* Card actions */}
        {[...(card.fields.actions || [])]
          .sort((a, b) =>
            (a.fields?.title || "").localeCompare(
              b.fields?.title || "",
              undefined,
              {
                sensitivity: "base",
              },
            ),
          )
          .map((action: Action, idx: number) => {
            const file = action.fields?.files?.fields?.file;
            const fileName = file?.fileName;
            const url = action.fields?.url;
            const isPdf = isPdfFile(fileName);
            const isExternalSiteLink = isExternalSiteAction(
              url,
              action.fields?.isInternal,
              Boolean(file),
            );
            const leadingIconSrc = resolveLeadingIconSrc(action.fields, isPdf);
            const trailingExternalIconSrc = resolveTrailingExternalIconSrc(
              action.fields,
            );

            if (!file && !url) return null;
            const href = resolveActionHref(action.fields);
            return (
              <div
                key={`${card.fields.title}-${idx}`}
                className="action-link-item pb-3"
              >
                <Link
                  href={href}
                  target="_blank"
                  rel={UITexts.noopenerNoreferrer}
                  className={`d-flex align-items-center text-primary text-decoration-underline action-link ${isExternalSiteLink && trailingExternalIconSrc ? "justify-content-between justify-content-md-start" : ""}`}
                >
                  <div className="d-flex align-items-center">
                    {leadingIconSrc && (
                      <Image
                        src={leadingIconSrc}
                        alt={UITexts.pdf}
                        width={SIZE.thirty}
                        height={SIZE.thirtySix}
                        className="me-2"
                      />
                    )}
                    <span className="fs-18">{action.fields.title}</span>
                  </div>
                  {isExternalSiteLink && trailingExternalIconSrc && (
                    <Image
                      src={trailingExternalIconSrc}
                      alt={UITexts.externalIconAlt}
                      width={SIZE.twenty}
                      height={SIZE.twenty}
                      className="ms-2"
                    />
                  )}
                </Link>
              </div>
            );
          })}
      </div>
    ));
  };

  const isStateSelected = selectedState !== UITexts?.selectStateText;

  useEffect(() => {
    if (!showDropdown) {
      const id = requestAnimationFrame(() => setSearchTerm(""));
      return () => cancelAnimationFrame(id);
    }
  }, [showDropdown]);

  useEffect(() => {
    if (!showDropdown) return;
    const id = requestAnimationFrame(() => {
      searchInputRef.current?.focus();
    });
    return () => cancelAnimationFrame(id);
  }, [showDropdown]);

  useEffect(() => {
    return () => {
      if (typeaheadTimeoutRef.current) {
        globalThis.clearTimeout(typeaheadTimeoutRef.current);
      }
    };
  }, []);

  const filteredStates = useMemo(() => {
    const stateOptions = formFields?.options || [];
    if (!searchTerm) return stateOptions;

    return stateOptions.filter((state: string) =>
      state.toLowerCase().startsWith(searchTerm.toLowerCase()),
    );
  }, [formFields?.options, searchTerm]);

  if (!data) return null;

  return (
    <div className="container-xxl provider-library">
      <div className="px-md-3 px-1">
        {section && (
          <div className="row mb-5">
            <div className="col-12">
              {
                <div className="border rounded p-4 bg-light-gray">
                  {/*Dropdown */}
                  <div className="position-relative w-100">
                    <label
                      htmlFor="dropdown"
                      className="form-label fw-semibold h4 dropdown-label text-primary"
                    >
                      {formFields?.label}
                    </label>
                    <div>
                      <button
                        ref={buttonRef}
                        type="button"
                        onClick={toggleDropdown}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" || e.key === " ") {
                            e.preventDefault();
                            toggleDropdown();
                          } else if (e.key === "ArrowDown") {
                            e.preventDefault();
                            setShowDropdown(true);
                            requestAnimationFrame(() => {
                              searchInputRef.current?.focus();
                            });
                          } else if (e.key === "Escape") {
                            e.preventDefault();
                            setShowDropdown(false);
                          }
                        }}
                        onKeyUp={(e) => {
                          if (
                            isPrintableKey(
                              e.key,
                              e.altKey,
                              e.ctrlKey,
                              e.metaKey,
                            )
                          ) {
                            e.preventDefault();
                            handleDropdownTypeahead(e.key);
                          }
                        }}
                        tabIndex={0}
                        aria-haspopup={UITexts.listbox}
                        aria-label={`${UITexts.stateSelection}: ${selectedState.split("-")[0]}`}
                        className="state-dropdown-wrapper btn btn-lights bg-white text-nowrap text-body w-100 d-flex justify-content-between align-items-center dropdown-toggle-custom mt-2"
                      >
                        <span
                          className={`${
                            isStateSelected ? "text-selected-state" : ""
                          } select-state text-heading-primary`}
                        >
                          {selectedState.split("-")[0]}
                        </span>

                        <FontAwesomeIcon
                          icon={faChevronDown}
                          className={`chevron-icon ${showDropdown ? "rotated" : ""}`}
                          aria-hidden="true"
                          size="xs"
                        />
                      </button>
                    </div>
                    <ul
                      className={`dropdown-menu dropdown-style mt-1 ${
                        showDropdown ? "show" : ""
                      }`}
                      ref={menuRef}
                      role={UITexts.listbox}
                    >
                      {/* Search input */}
                      <li className="px-3 py-2">
                        <div className="position-relative">
                          <FontAwesomeIcon
                            icon={faMagnifyingGlass}
                            className="position-absolute top-50 start-0 translate-middle-y ms-2 text-muted"
                          />

                          <input
                            type="text"
                            className="form-control search-container"
                            ref={searchInputRef}
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            onClick={(e) => e.stopPropagation()}
                            onKeyDown={(e) => {
                              if (
                                e.key === "Enter" &&
                                filteredStates.length > 0
                              ) {
                                handleSelect(filteredStates[0]);
                                setSearchTerm("");
                                return;
                              }
                              if (
                                e.key === "ArrowDown" &&
                                filteredStates.length > 0
                              ) {
                                e.preventDefault();
                                focusDropdownOption(0, filteredStates.length);
                                return;
                              }
                              if (e.key === "Escape") {
                                e.preventDefault();
                                setShowDropdown(false);
                                buttonRef.current?.focus();
                              }
                            }}
                          />
                        </div>
                      </li>

                      {/* State options */}
                      {filteredStates.length > 0 ? (
                        filteredStates.map((state: string, idx: number) => (
                          <li key={`${state}-${idx}`}>
                            <button
                              className="dropdown-item text-nowrap text-body"
                              role={UITexts.option}
                              aria-selected={selectedState === state}
                              ref={(el) => {
                                optionRefs.current[idx] = el;
                              }}
                              onClick={() => {
                                handleSelect(state);
                                setSearchTerm("");
                              }}
                              onKeyDown={(e) => {
                                if (e.key === "ArrowDown") {
                                  e.preventDefault();
                                  focusDropdownOption(
                                    idx + 1,
                                    filteredStates.length,
                                  );
                                  return;
                                }
                                if (e.key === "ArrowUp") {
                                  e.preventDefault();
                                  if (idx === 0) {
                                    searchInputRef.current?.focus();
                                  } else {
                                    focusDropdownOption(
                                      idx - 1,
                                      filteredStates.length,
                                    );
                                  }
                                  return;
                                }
                                if (e.key === "Escape") {
                                  e.preventDefault();
                                  setShowDropdown(false);
                                  buttonRef.current?.focus();
                                  return;
                                }
                                if (e.key === "Enter" || e.key === " ") {
                                  e.preventDefault();
                                  handleSelect(state);
                                  setSearchTerm("");
                                }
                              }}
                              onKeyUp={(e) => {
                                if (
                                  isPrintableKey(
                                    e.key,
                                    e.altKey,
                                    e.ctrlKey,
                                    e.metaKey,
                                  )
                                ) {
                                  e.preventDefault();
                                  handleDropdownTypeahead(e.key);
                                }
                              }}
                            >
                              {state.split("-")[0]}
                            </button>
                          </li>
                        ))
                      ) : (
                        <li className="px-3 py-2 text-muted">
                          {UITexts.noResultsFound}
                        </li>
                      )}
                    </ul>
                  </div>
                </div>
              }

              <div className={`bg-accordion-surface `}>
                <p className="customh3 text-primary state-title fw-semibold">
                  {selectedCard?.fields?.title}
                </p>
                <section
                  className="accordion"
                  aria-label={UITexts.accordionContent}
                >
                  {selectedCard?.fields?.accordians?.map(
                    (accordion: Accordion, index: number) => {
                      const isOpen = openAccordions.includes(index);
                      return (
                        <div
                          key={`${accordion?.fields?.title}-${index}`}
                          className={`accordian-layout-item mb-3 faq-box ${isOpen ? "accordion-open" : ""}`}
                        >
                          <h2
                            className="accordion-header acc-header-custom"
                            id={`heading${index}`}
                          >
                            <button
                              className={`accordion-button ${
                                isOpen ? "accordion-btn-open" : "collapsed"
                              }  fw-semibold text-primary`}
                              type="button"
                              aria-expanded={isOpen}
                              onClick={() => toggleAccordion(index)}
                              aria-controls={`collapse${index}`}
                              aria-label={`${
                                isOpen ? UITexts.collapse : UITexts.expand
                              } ${accordion?.fields?.title}`}
                            >
                              <div className="d-flex justify-content-between align-items-center w-100 p-3 accordion-heading">
                                <span>{accordion?.fields?.title}</span>

                                {isOpen
                                  ? minusIconUrl && (
                                      <Image
                                        src={
                                          getSafeImageSrc(minusIconUrl) || ""
                                        }
                                        alt={UITexts.collapse}
                                        width={SIZE.twentyFive}
                                        height={SIZE.twentyFive}
                                      />
                                    )
                                  : plusIconUrl && (
                                      <Image
                                        src={getSafeImageSrc(plusIconUrl)}
                                        alt={UITexts.expand}
                                        width={SIZE.twentyFive}
                                        height={SIZE.twentyFive}
                                      />
                                    )}
                              </div>
                            </button>
                          </h2>
                          <div
                            id={`collapse${index}`}
                            className={`accordion-collapse collapse ${isOpen ? "show " : ""}`}
                          >
                            <div
                              className={`accordion-body p-3 pb-0${isOpen ? "accordion-body-open" : ""}`}
                            >
                              {renderAccordionContent(accordion)}
                            </div>
                          </div>
                        </div>
                      );
                    },
                  )}
                </section>
              </div>

              {isStateSelected && !selectedCard && noDocCard && (
                <div className="no-documents-card mt-5">
                  {noDocCardIcon && (
                    <Image
                      src={getSafeImageSrc(noDocCardIcon)}
                      alt={UITexts.noDocuments}
                      width={SIZE.thirty}
                      height={SIZE.thirty}
                    />
                  )}
                  <div className="no-doc-content">
                    {noDocCard?.fields?.title}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
