"use client";

import React, { useEffect, useRef, useState, useMemo } from "react";
import { documentToReactComponents } from "@contentful/rich-text-react-renderer";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faChevronDown, faSearch } from "@fortawesome/free-solid-svg-icons";
import FormComponent from "@/components/FormComponent";
import Image from "next/image";
import { BLOCKS, INLINES, Document } from "@contentful/rich-text-types";
import type { Options } from "@contentful/rich-text-react-renderer";
import Link from "next/link";
import "@/styles/DropdownForm.css";
import { FormSectionFields } from "@/types/dynamicForm.types";
import {
  getSafeImageSrc,
  getLinkTargetProps,
  isExternalLink,
} from "@/utils/commonHelper";

import {
  DropDownFormProps,
  CardData,
  SecondaryContent,
  SectionData,
  ActionLink,
} from "@/types/dropDownForm.types";
import { SIZE, UITexts } from "@/utils/constants";
import { getPdfUrl } from "@/utils/getPdfUrl";

const richTextOptions: Options = {
  renderNode: {
    //headings in rich text
    [BLOCKS.HEADING_1]: (node, children) => (
      <h1 className="text-primary">{children}</h1>
    ),
    [BLOCKS.HEADING_2]: (node, children) => (
      <p className="customh2 text-primary data-heading pt-0 pb-0 fw-semibold">
        {children}
      </p>
    ),
    [BLOCKS.HEADING_3]: (node, children) => (
      <p className="customh3 text-primary">{children}</p>
    ),
    [BLOCKS.HEADING_4]: (node, children) => (
      <p className="customh4 text-primary data-heading pt-0 pb-0">{children}</p>
    ),
    [BLOCKS.HEADING_5]: (node, children) => (
      <p className="customh5 text-primary">{children}</p>
    ),
    [BLOCKS.HEADING_6]: (node, children) => (
      <p className="customh6 text-primary">{children}</p>
    ),

    // Hyperlinks
    [INLINES.HYPERLINK]: (node, children: React.ReactNode) => {
      const url = node.data.uri;
      const external = isExternalLink(url);

      return (
        <Link
          href={url}
          {...getLinkTargetProps(!external)}
          className="text-primary text-decoration-none"
        >
          {children}
        </Link>
      );
    },

    // Inline embedded entry (icons)
    [INLINES.EMBEDDED_ENTRY]: (node) => {
      const fields = node?.data?.target?.fields;
      if (!fields) return null;

      const rawIconUrl =
        fields?.icon?.fields?.file?.url ||
        fields?.icons?.[0]?.fields?.file?.url;

      const icon = getSafeImageSrc(rawIconUrl);

      const title = fields?.title;

      return (
        <span className="me-2 rich-inline-icon">
          {icon && (
            <Image
              src={icon}
              alt={title ?? ""}
              width={SIZE.thirtySix}
              height={SIZE.thirtySix}
              className="img-fluid align-middle text-primary"
            />
          )}
        </span>
      );
    },
  },
};

const getNextDownIndex = (
  currentIndex: number,
  optionCount: number,
): number => {
  if (currentIndex < 0) return 0;
  if (currentIndex < optionCount - 1) return currentIndex + 1;
  return 0;
};

const getNextUpIndex = (currentIndex: number, optionCount: number): number => {
  if (currentIndex < 0) return optionCount - 1;
  if (currentIndex > 0) return currentIndex - 1;
  return optionCount - 1;
};

const DropdownFormWithContent: React.FC<DropDownFormProps> = ({ data }) => {
  const { sections = [] } = data;

  const dropdownFields = useMemo(() => data.forms || [], [data.forms]);

  const [dropdownValues, setDropdownValues] = useState<Record<string, string>>(
    {},
  );

  const [searchTerms, setSearchTerms] = useState<Record<string, string>>({});
  const [openDropdown, setOpenDropdown] = useState<string | null>(null);
  const [highlightedIndices, setHighlightedIndices] = useState<
    Record<string, number>
  >({});
  const typeaheadStateRef = useRef<
    Record<
      string,
      { buffer: string; timeoutId: ReturnType<typeof setTimeout> | null }
    >
  >({});

  // Find file online section slug for default tab
  const fileOnlineSectionSlug =
    sections?.find(
      (s) => (s?.fields as { slug?: string })?.slug === UITexts.fileonline,
    )?.fields?.slug ||
    sections?.[0]?.fields?.slug ||
    "";

  const [activeTab, setActiveTab] = useState(fileOnlineSectionSlug);

  const dropdownMenuRefs = useRef<Record<string, HTMLUListElement | null>>({});
  const optionRefs = useRef<Record<string, Array<HTMLButtonElement | null>>>(
    {},
  );
  const searchInputRefs = useRef<Record<string, HTMLInputElement | null>>({});

  const getIconUrl = (keyword: string) =>
    data.icons?.find((icon) =>
      icon.fields.slug?.toLowerCase().includes(keyword),
    )?.fields.icon?.fields?.file?.url;

  const pdfIconUrl = getIconUrl("pdf");
  const linkIconUrl = getIconUrl("link");

  const handleDropdownChange = (slug: string, value: string) => {
    setDropdownValues((prev) => ({
      ...prev,
      [slug]: value,
    }));
  };
  const getFilteredOptions = (slug: string): string[] => {
    const field = dropdownFields?.find((f) => f?.fields?.slug === slug);
    const options = field?.fields?.options || [];
    const searchTerm = (searchTerms[slug] || "").toLowerCase().trim();

    let processedOptions = [...options];

    const hasYes = processedOptions.some((o) => o.toLowerCase() === "yes");
    const hasNo = processedOptions.some((o) => o.toLowerCase() === "no");

    if (hasYes && hasNo) {
      processedOptions.sort((a: string, b: string) => {
        const order = ["yes", "no"];
        const aIndex = order.indexOf(a.toLowerCase());
        const bIndex = order.indexOf(b.toLowerCase());

        if (aIndex !== -1 || bIndex !== -1) {
          return aIndex - bIndex;
        }

        return a.localeCompare(b);
      });
    } else {
      processedOptions.sort((a: string, b: string) => a.localeCompare(b));
    }

    return processedOptions.filter((option: string) =>
      option.toLowerCase().startsWith(searchTerm),
    );
  };

  const handleOptionSelect = (slug: string, value: string) => {
    handleDropdownChange(slug, value);
    setOpenDropdown(null);
    setSearchTerms((prev) => ({ ...prev, [slug]: "" }));
    setHighlightedIndices((prev) => ({ ...prev, [slug]: -1 }));
  };

  const allDropdownsSelected = dropdownFields.every(
    (field) => dropdownValues[field.fields?.slug || ""],
  );

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      const target = event.target as Node;

      let isClickInside = false;

      dropdownFields.forEach((field) => {
        const slug = field.fields?.slug;
        if (!slug) return;
        if (
          dropdownMenuRefs.current[slug]?.contains(target) ||
          (event.target as HTMLElement)?.closest(`[data-dropdown="${slug}"]`)
        ) {
          isClickInside = true;
        }
      });

      if (!isClickInside) {
        setOpenDropdown(null);
      }
    }

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [dropdownFields]);

  useEffect(() => {
    if (!openDropdown) return;
    const id = requestAnimationFrame(() => {
      if (openDropdown === UITexts.medicaidPlan) {
        optionRefs.current[openDropdown]?.[0]?.focus();
      } else {
        searchInputRefs.current[openDropdown]?.focus();
      }
    });
    return () => cancelAnimationFrame(id);
  }, [openDropdown]);

  const handleKeyDown = (
    slug: string,
    e: React.KeyboardEvent<HTMLInputElement>,
  ) => {
    const filteredOptions = getFilteredOptions(slug);
    if (!filteredOptions.length) return;

    const currentIndex = highlightedIndices[slug] ?? -1;

    if (e.key === "ArrowDown") {
      e.preventDefault();
      const nextIndex = getNextDownIndex(currentIndex, filteredOptions.length);
      setHighlightedIndices((prev) => ({ ...prev, [slug]: nextIndex }));
      scrollToOption(slug, nextIndex);
      optionRefs.current[slug]?.[nextIndex]?.focus();
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      const nextIndex = getNextUpIndex(currentIndex, filteredOptions.length);
      setHighlightedIndices((prev) => ({ ...prev, [slug]: nextIndex }));
      scrollToOption(slug, nextIndex);
      optionRefs.current[slug]?.[nextIndex]?.focus();
    } else if (e.key === "Enter") {
      e.preventDefault();
      const selectedOption = filteredOptions[currentIndex];
      if (selectedOption) {
        handleOptionSelect(slug, selectedOption);
      }
    } else if (e.key === "Escape") {
      e.preventDefault();
      setOpenDropdown(null);
    }
  };

  const handleOptionKeyDown =
    (slug: string, idx: number, option: string, totalOptions: number) =>
    (e: React.KeyboardEvent<HTMLButtonElement>) => {
      if (e.key === "ArrowDown") {
        e.preventDefault();
        const nextIndex = idx < totalOptions - 1 ? idx + 1 : 0;
        setHighlightedIndices((prev) => ({ ...prev, [slug]: nextIndex }));
        scrollToOption(slug, nextIndex);
        optionRefs.current[slug]?.[nextIndex]?.focus();
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        const nextIndex = idx > 0 ? idx - 1 : totalOptions - 1;
        setHighlightedIndices((prev) => ({ ...prev, [slug]: nextIndex }));
        scrollToOption(slug, nextIndex);
        optionRefs.current[slug]?.[nextIndex]?.focus();
      } else if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        handleOptionSelect(slug, option);
      } else if (e.key === "Escape") {
        e.preventDefault();
        setOpenDropdown(null);
      }
    };

  const scrollToOption = (slug: string, index: number) => {
    if (!optionRefs.current[slug]) {
      optionRefs.current[slug] = [];
    }

    const optionEl = optionRefs.current[slug][index];
    const dropdownEl = dropdownMenuRefs.current[slug];

    if (optionEl && dropdownEl) {
      const optionTop = optionEl.offsetTop;
      const optionBottom = optionTop + optionEl.offsetHeight;
      const dropdownScrollTop = dropdownEl.scrollTop;
      const dropdownHeight = dropdownEl.clientHeight;

      if (optionTop < dropdownScrollTop) {
        dropdownEl.scrollTop = optionTop;
      } else if (optionBottom > dropdownScrollTop + dropdownHeight) {
        dropdownEl.scrollTop = optionBottom - dropdownHeight;
      }
    }
  };

  const handleMenuTypeahead = (
    e: React.KeyboardEvent,
    key: string,
    root?: HTMLElement | null,
  ): void => {
    if (e.key.length !== 1) return;
    const scope = root ?? (e.currentTarget as HTMLElement);
    const items = Array.from(
      scope.querySelectorAll<HTMLElement>("[data-search]"),
    );
    if (items.length === 0) return;

    const state = typeaheadStateRef.current[key] ?? {
      buffer: "",
      timeoutId: null,
    };

    state.buffer = `${state.buffer}${e.key.toLowerCase()}`;
    if (state.timeoutId) {
      globalThis.clearTimeout(state.timeoutId);
    }
    state.timeoutId = globalThis.setTimeout(() => {
      typeaheadStateRef.current[key] = { buffer: "", timeoutId: null };
    }, 500);
    typeaheadStateRef.current[key] = state;

    const match = items.find((item) => {
      const text = (item.dataset.search ?? item.textContent ?? "")
        .trim()
        .toLowerCase();
      return text.startsWith(state.buffer);
    });
    if (match) {
      e.preventDefault();
      match.focus();
    }
  };

  const isPrintableKey = (
    key: string,
    altKey: boolean,
    ctrlKey: boolean,
    metaKey: boolean,
  ) => key.length === 1 && !altKey && !ctrlKey && !metaKey;

  const focusTypeaheadMatch = (key: string, slug: string) => {
    const menuRoot = dropdownMenuRefs.current[slug];
    if (!menuRoot) return;
    const items = Array.from(
      menuRoot.querySelectorAll<HTMLElement>("[data-search]"),
    );
    const normalizedKey = key.toLowerCase();
    const match = items.find((item) => {
      const text = (item.dataset.search ?? item.textContent ?? "")
        .trim()
        .toLowerCase();
      return text.startsWith(normalizedKey);
    });
    match?.focus();
  };

  const selectedState = dropdownValues[UITexts.grievanceStateC] || "";
  const selectedMedicaid = dropdownValues[UITexts.medicaidPlan] || "";

  // Get language dropdown slug (third dropdown)
  const languageDropdownSlug = dropdownFields[2]?.fields?.slug || "";
  const selectedLanguage = dropdownValues[languageDropdownSlug] || "";

  // Extract sections by slug
  const fileOnlineSection = sections.find(
    (s) => (s.fields as { slug?: string })?.slug === UITexts.fileonline,
  )?.fields;
  const otherWaysSection = sections.find(
    (s) => (s.fields as { slug?: string })?.slug === UITexts.otherWaysToFile,
  )?.fields;
  const moreDocumentsSection = sections.find(
    (s) => (s.fields as { slug?: string })?.slug === UITexts.moreDocument,
  )?.fields;

  const grievanceFormSection = (
    fileOnlineSection as { sections?: SectionData[] }
  )?.sections?.[0]?.fields;

  //  Get sections from otherWaysSection for filtering by state and language
  const otherWaysSections =
    otherWaysSection &&
    typeof otherWaysSection === "object" &&
    "sections" in otherWaysSection
      ? (
          otherWaysSection as {
            sections?: Array<{
              fields?: { title?: string; slug?: string; actions?: CardData[] };
            }>;
          }
        ).sections || []
      : [];

  // Find the section matching the selected state
  const matchingStateSection = otherWaysSections.find((section) => {
    const sectionTitle = section.fields?.title?.toLowerCase().trim();
    const normalizedState = selectedState.toLowerCase().trim();
    return sectionTitle === normalizedState;
  });

  // Filter actions by language if both state and language are selected
  const filteredActionsByLanguage = (() => {
    if (!matchingStateSection) {
      return [];
    }

    if (!selectedLanguage) {
      return [];
    }

    const actions = matchingStateSection.fields?.actions || [];

    const filtered = actions.filter((action: CardData) => {
      const actionLanguage = (action.fields as { languageToggle?: string })
        ?.languageToggle;
      return actionLanguage?.toLowerCase() === selectedLanguage.toLowerCase();
    });

    return filtered;
  })();

  //  For rendering the cards below
  const otherWaysCards =
    otherWaysSection &&
    typeof otherWaysSection === "object" &&
    "cards" in otherWaysSection
      ? (otherWaysSection as { cards?: CardData[] }).cards || []
      : [];

  const stateFilteredCards = otherWaysCards.filter((card: CardData) => {
    if (!selectedState) {
      return false;
    }

    const cardTitle = card.fields?.title || "";

    const normalizedSelectedState = selectedState.toLowerCase().trim();
    const normalizedTitle = cardTitle.toLowerCase().trim();

    return normalizedTitle.includes(normalizedSelectedState);
  });

  const matchingStateCard = stateFilteredCards[0];
  const stateCardSubtitle = (
    matchingStateCard?.fields as { subTitle?: Document }
  )?.subTitle;

  const allDocumentCards =
    moreDocumentsSection &&
    typeof moreDocumentsSection === "object" &&
    "cards" in moreDocumentsSection
      ? (moreDocumentsSection as { cards?: CardData[] }).cards || []
      : [];
  const documentCards = (() => {
    // Filter links from More Documents section by state, yes/no, and language
    if (!selectedState || !selectedMedicaid || !selectedLanguage) {
      return [];
    }

    // Find the state card by title
    const stateCard = allDocumentCards.find((card: CardData) => {
      const cardTitle = (card.fields as { title?: string })?.title;
      return (
        cardTitle?.toLowerCase().trim() === selectedState.toLowerCase().trim()
      );
    });

    if (!stateCard) {
      return [];
    }

    // Find the Yes/No card in secondaryContent
    const secondaryContent = (
      stateCard.fields as {
        secondaryContent?: Array<{
          fields?: { title?: string; actions?: CardData[] };
        }>;
      }
    )?.secondaryContent;

    const yesNoCard = secondaryContent?.find((content) => {
      const contentTitle = (content.fields as { title?: string })?.title;
      return (
        contentTitle?.toLowerCase().trim() ===
        selectedMedicaid.toLowerCase().trim()
      );
    });

    if (!yesNoCard) {
      return [];
    }

    // Get actions from the Yes/No card and filter by language
    const actions = yesNoCard.fields?.actions || [];

    const filtered = actions.filter((action: CardData) => {
      const actionLanguage = (action.fields as { languageToggle?: string })
        ?.languageToggle;
      return actionLanguage?.toLowerCase() === selectedLanguage.toLowerCase();
    });

    return filtered;
  })();

  function isFormSection(section: unknown): section is FormSectionFields {
    return (
      typeof section === "object" &&
      section !== null &&
      "forms" in section &&
      Array.isArray((section as FormSectionFields).forms)
    );
  }

  // Helper to render action buttons with icons
  const renderActionButton = (
    action: CardData | { fields?: Record<string, unknown> },
  ) => {
    if (!action?.fields) return null;

    const fields = action?.fields as ActionLink;
    const title = fields?.title;
    const isInternal = fields?.isInternal;
    const url = fields?.files?.fields?.file?.url || fields?.url;
    const fileName = fields?.files?.fields?.file?.fileName;
    const safeUrl = fileName ? getPdfUrl(fileName) : url!;

    return isInternal ? (
      <Link
        href={safeUrl}
        className="action-link d-flex align-items-center gap-2 btn btn-link text-primary text-decoration-none p-0"
      >
        {pdfIconUrl && (
          <Image
            src={getSafeImageSrc(pdfIconUrl)}
            alt={UITexts.image}
            width={SIZE.thirty}
            height={SIZE.thirty}
            className="img-fluid"
          />
        )}
        <span className="min-text ">{title}</span>
        {linkIconUrl && (
          <Image
            src={getSafeImageSrc(linkIconUrl)}
            alt={UITexts.image}
            width={SIZE.twenty}
            height={SIZE.twenty}
            className="img-fluid"
          />
        )}
      </Link>
    ) : (
      <a
        href={safeUrl}
        target="_blank"
        rel={UITexts.noopenerNoreferrer}
        className="action-link d-flex align-items-center gap-2 btn btn-link text-primary text-decoration-none p-0"
      >
        {pdfIconUrl && (
          <Image
            src={getSafeImageSrc(pdfIconUrl)}
            alt={UITexts.image}
            width={SIZE.thirtySix}
            height={SIZE.thirtySix}
            className="img-fluid me-3"
          />
        )}
        <span className="min-text ">{title}</span>
        {linkIconUrl && (
          <Image
            src={getSafeImageSrc(linkIconUrl)}
            alt={UITexts.image}
            width={SIZE.twenty}
            height={SIZE.twenty}
            className="img-fluid"
          />
        )}
      </a>
    );
  };

  return (
    <div className="container-xxl drop-down-content bottom-styles">
      <div className="px-md-3">
        {/* Subtitle */}
        {data?.subTitle && (
          <div className="min-text top-content rich-data">
            {documentToReactComponents(data?.subTitle, richTextOptions)}
          </div>
        )}

        {/* Multiple Dropdowns in Row */}
        <div className="dropdown-background border rounded grievance-card">
          {data?.secondaryContent && (
            <div className="drop-downs">
              {documentToReactComponents(
                data?.secondaryContent,
                richTextOptions,
              )}
            </div>
          )}
          <div className="row gap-3 gap-md-0">
            {dropdownFields.map((field) => {
              const slug = field?.fields?.slug || "";
              const label = field?.fields?.label || "";
              const placeholder = field?.fields?.placeholder || "Select";
              const selectedValue = dropdownValues[slug] || "";
              const isOpen = openDropdown === slug;
              const filteredOptions = getFilteredOptions(slug);
              const highlightedIndex = highlightedIndices[slug] ?? -1;

              return (
                // <div key={slug} className="col-12 col-md-6 col-lg-3 w-md-25 mt-3" data-dropdown={slug}>
                <div
                  key={slug}
                  className={`mt-3 ${
                    slug === dropdownFields[2]?.fields?.slug
                      ? "col-12 col-md-12 col-lg-3"
                      : "col-12 col-md-6 col-lg-3"
                  }`}
                  data-dropdown={slug}
                >
                  {label && (
                    <label className="dropdown-lable-name mb-2">{label}</label>
                  )}

                  <div className="dropdown position-relative">
                    <button
                      id={slug}
                      aria-haspopup="listbox"
                      aria-expanded={isOpen}
                      onClick={() => {
                        setOpenDropdown(isOpen ? null : slug);
                        setHighlightedIndices((prev) => ({
                          ...prev,
                          [slug]: -1,
                        }));
                      }}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          setOpenDropdown(isOpen ? null : slug);
                          if (!isOpen) {
                            setHighlightedIndices((prev) => ({
                              ...prev,
                              [slug]: 0,
                            }));
                          }
                          return;
                        }

                        if (e.key === "ArrowDown" || e.key === "ArrowUp") {
                          e.preventDefault();
                          const shouldOpen = !isOpen;
                          if (shouldOpen) {
                            setOpenDropdown(slug);
                          }

                          const direction =
                            e.key === "ArrowDown" ? "down" : "up";
                          const lastIndex = Math.max(
                            filteredOptions.length - 1,
                            0,
                          );

                          if (slug === UITexts.medicaidPlan) {
                            const nextIndex =
                              direction === "down" ? 0 : lastIndex;
                            setHighlightedIndices((prev) => ({
                              ...prev,
                              [slug]: nextIndex,
                            }));
                            requestAnimationFrame(() => {
                              optionRefs.current[slug]?.[nextIndex]?.focus();
                              scrollToOption(slug, nextIndex);
                            });
                          } else {
                            setHighlightedIndices((prev) => ({
                              ...prev,
                              [slug]: -1,
                            }));
                            requestAnimationFrame(() => {
                              searchInputRefs.current[slug]?.focus();
                            });
                          }
                          return;
                        }

                        if (
                          !isPrintableKey(e.key, e.altKey, e.ctrlKey, e.metaKey)
                        )
                          return;

                        e.preventDefault();
                        setOpenDropdown(slug);
                        setHighlightedIndices((prev) => ({
                          ...prev,
                          [slug]: 0,
                        }));

                        if (slug !== UITexts.medicaidPlan) {
                          setSearchTerms((prev) => ({
                            ...prev,
                            [slug]: e.key,
                          }));
                          requestAnimationFrame(() => {
                            searchInputRefs.current[slug]?.focus();
                            searchInputRefs.current[slug]?.setSelectionRange(
                              1,
                              1,
                            );
                          });
                          return;
                        }

                        requestAnimationFrame(() => {
                          focusTypeaheadMatch(e.key, slug);
                        });
                      }}
                      className="d-flex justify-content-between align-items-center bg-white border rounded-3 p-2 w-100 field-styles"
                    >
                      <span className="me-4 ms-2 text-blue">
                        {selectedValue || placeholder}
                      </span>

                      <FontAwesomeIcon
                        icon={faChevronDown}
                        className={`dropdown-icon ${isOpen ? "open" : ""}`}
                      />
                    </button>

                    {isOpen && (
                      <ul
                        ref={(el) => {
                          dropdownMenuRefs.current[slug] = el;
                        }}
                        className="dropdown-menu show overflow-auto mt-2 custom-dropdown w-100"
                        aria-label={label}
                        onKeyDownCapture={(e) => {
                          if (slug === UITexts.medicaidPlan) {
                            handleMenuTypeahead(
                              e,
                              `yesno-${slug}`,
                              dropdownMenuRefs.current[slug],
                            );
                          }
                        }}
                      >
                        {/* Search Input - Hide for Yes/No dropdown */}
                        {slug !== UITexts.medicaidPlan && (
                          <li className="px-2 py-1">
                            <div className="input-group border rounded">
                              <span className="input-group-text bg-white border-0">
                                <FontAwesomeIcon icon={faSearch} />
                              </span>
                              <input
                                ref={(el) => {
                                  searchInputRefs.current[slug] = el;
                                }}
                                type="text"
                                className="form-control border-0 shadow-none focus-ring-0"
                                placeholder={UITexts.search}
                                value={searchTerms[slug] || ""}
                                onChange={(e) => {
                                  setSearchTerms((prev) => ({
                                    ...prev,
                                    [slug]: e.target.value,
                                  }));
                                  setHighlightedIndices((prev) => ({
                                    ...prev,
                                    [slug]: -1,
                                  }));
                                }}
                                onKeyDown={(e) => handleKeyDown(slug, e)}
                              />
                            </div>
                          </li>
                        )}

                        {/* Options */}
                        {filteredOptions.map((option: string, idx: number) => {
                          const isSelected = selectedValue === option;
                          const isHighlighted = highlightedIndex === idx;

                          return (
                            <li key={option}>
                              <button
                                type="button"
                                aria-pressed={isSelected}
                                className={`dropdown-item
          ${isSelected ? "subnavbar-dropdown-item-active" : ""}
          ${isHighlighted ? "dropdown-item text-body" : ""}
          `}
                                data-search={option}
                                ref={(el) => {
                                  if (!optionRefs.current[slug]) {
                                    optionRefs.current[slug] = [];
                                  }
                                  optionRefs.current[slug][idx] = el;
                                }}
                                onClick={() => handleOptionSelect(slug, option)}
                                onKeyDown={handleOptionKeyDown(
                                  slug,
                                  idx,
                                  option,
                                  filteredOptions.length,
                                )}
                              >
                                {option}
                              </button>
                            </li>
                          );
                        })}

                        {filteredOptions.length === 0 && (
                          <li className="px-2 py-2 text-muted text-center">
                            {UITexts.noOptions}
                          </li>
                        )}
                      </ul>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Tabs - Only show after all dropdowns selected */}
        {allDropdownsSelected && (
          <>
            {/* Nav Tabs */}
            <div className="custom-tabs-wrapper">
              <ul className="nav nav-tabs custom-scroll-tabs mt-5 mb-5 border-bottom">
                {" "}
                {fileOnlineSection && (
                  <li className="nav-item custom-tab-item">
                    <button
                      className={`nav-link custom-tab-button ${
                        activeTab === fileOnlineSection?.slug ? "active" : ""
                      }`}
                      id={UITexts.fileonlinetab}
                      data-bs-toggle="tab"
                      data-bs-target={`#${UITexts.fileonlinecontent}`}
                      type="button"
                      role="tab"
                      aria-controls={UITexts.fileonlinecontent}
                      aria-selected={activeTab === fileOnlineSection?.slug}
                      onClick={() =>
                        setActiveTab(fileOnlineSection?.slug || "")
                      }
                    >
                      {fileOnlineSection?.title}
                    </button>
                  </li>
                )}
                {otherWaysSection && (
                  <li className="nav-item custom-tab-item">
                    <button
                      className={`nav-link custom-tab-button ${
                        activeTab === otherWaysSection?.slug ? "active" : ""
                      }`}
                      id={UITexts.otherwaystab}
                      data-bs-toggle="tab"
                      data-bs-target={`#${UITexts.otherwayscontent}`}
                      type="button"
                      role="tab"
                      aria-controls={UITexts.otherwayscontent}
                      aria-selected={activeTab === otherWaysSection?.slug}
                      onClick={() => setActiveTab(otherWaysSection?.slug || "")}
                    >
                      {otherWaysSection?.title}
                    </button>
                  </li>
                )}
                {moreDocumentsSection && (
                  <li className="nav-item custom-tab-item">
                    <button
                      className={`nav-link custom-tab-button ${
                        activeTab === moreDocumentsSection?.slug ? "active" : ""
                      }`}
                      id={UITexts.moredocumenttab}
                      data-bs-toggle="tab"
                      data-bs-target={`#${UITexts.moredocumentcontent}`}
                      type="button"
                      role="tab"
                      aria-controls={UITexts.moredocumentcontent}
                      aria-selected={activeTab === moreDocumentsSection?.slug}
                      onClick={() =>
                        setActiveTab(moreDocumentsSection?.slug || "")
                      }
                    >
                      {moreDocumentsSection?.title}
                    </button>
                  </li>
                )}
              </ul>
            </div>

            {/* Tab Content */}
            <div className="tab-content mt-4">
              {fileOnlineSection && (
                <div
                  className={`tab-pane fade ${
                    activeTab === fileOnlineSection?.slug ? "show active" : ""
                  }`}
                  id={UITexts.fileonlinecontent}
                  role="tabpanel"
                  aria-labelledby={UITexts.fileonlinetab}
                >
                  <div>
                    {/* Tab Description */}
                    {fileOnlineSection?.subTitle && (
                      <div className="mb-4">
                        {documentToReactComponents(
                          fileOnlineSection?.subTitle,
                          richTextOptions,
                        )}
                      </div>
                    )}

                    {grievanceFormSection &&
                      isFormSection(grievanceFormSection) && (
                        <div className="row gap-3 gap-md-0">
                          <div className="col-12">
                            <FormComponent
                              data={{
                                cards: [],
                                sections: [
                                  {
                                    fields: grievanceFormSection,
                                  },
                                ],
                                slug: data.slug,
                              }}
                            />
                          </div>
                        </div>
                      )}

                    {selectedState && stateCardSubtitle && (
                      <div className="mt-5 pt-4 border border-primary border-1 card-back-black p-4 rounded-3 text-body">
                        {documentToReactComponents(
                          stateCardSubtitle,
                          richTextOptions,
                        )}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {otherWaysSection && (
                <div
                  className={`tab-pane fade ${
                    activeTab === otherWaysSection?.slug ? "show active" : ""
                  }`}
                  id={UITexts.otherwayscontent}
                  role="tabpanel"
                  aria-labelledby={UITexts.otherwaystab}
                >
                  <div>
                    {otherWaysSection?.description && (
                      <div className="card text-body min-text dropdown-background border-0">
                        <div>
                          {documentToReactComponents(
                            otherWaysSection?.description,
                            richTextOptions,
                          )}
                        </div>
                      </div>
                    )}
                    {/* Tab Title */}

                    {otherWaysSection?.subTitle && (
                      <div className="text-blue fs-4 fw-semibold mb-3 mt-4">
                        {documentToReactComponents(
                          otherWaysSection?.subTitle,
                          richTextOptions,
                        )}
                      </div>
                    )}

                    {/* Primary Content */}
                    {(otherWaysSection as { primaryContent?: Document })
                      ?.primaryContent && (
                      <div className="mb-4">
                        {documentToReactComponents(
                          (otherWaysSection as { primaryContent?: Document })
                            .primaryContent!,
                          richTextOptions,
                        )}
                      </div>
                    )}

                    {/* NEW LOGIC: Render filtered links by state and language */}
                    {filteredActionsByLanguage.length > 0 && (
                      <div>
                        {filteredActionsByLanguage.map(
                          (action: CardData, idx: number) => (
                            <div
                              key={`action-${idx}-${action.sys?.id || "unknown"}`}
                              className="rounded-3 mt-4 card-background h-100 text-primary link-element"
                            >
                              {renderActionButton(action)}
                            </div>
                          ),
                        )}
                      </div>
                    )}

                    {filteredActionsByLanguage.length === 0 &&
                      selectedState &&
                      selectedLanguage && (
                        <div className="alert alert-info mt-4">
                          {UITexts.noOptions} {selectedState} -{" "}
                          {selectedLanguage}
                        </div>
                      )}

                    {/* OLD LOGIC: Keep old actions rendering if it exists (fallback) */}
                    {Array.isArray(
                      (otherWaysSection as { actions?: CardData[] })?.actions,
                    ) &&
                      (otherWaysSection as { actions?: CardData[] }).actions!
                        .length > 0 && (
                        <div className="rounded-3 p-3 mt-4 card-background h-100 text-primary link-element">
                          {(
                            otherWaysSection as { actions?: CardData[] }
                          ).actions!.map((action: CardData, idx: number) => (
                            <div
                              key={`action-${idx}-${action.sys?.id || "unknown"}`}
                            >
                              {renderActionButton(action)}
                            </div>
                          ))}
                        </div>
                      )}

                    {stateFilteredCards.length > 0 && (
                      <div className="row gap-4 mt-2">
                        {stateFilteredCards.map(
                          (card: CardData, index: number) => (
                            <div key={card.sys?.id || index} className="col-12">
                              <div>
                                {Array.isArray(
                                  (card.fields as { actions?: CardData[] })
                                    ?.actions,
                                ) &&
                                  (card.fields as { actions?: CardData[] })
                                    .actions!.length > 0 && (
                                    <div className="mt-3">
                                      {(
                                        card.fields as { actions?: CardData[] }
                                      ).actions!.map(
                                        (
                                          action: CardData,
                                          actionIdx: number,
                                        ) => (
                                          <div
                                            key={`action-${actionIdx}-${
                                              action.sys?.id || "unknown"
                                            }`}
                                            className="mb-2"
                                          >
                                            {renderActionButton(action)}
                                          </div>
                                        ),
                                      )}
                                    </div>
                                  )}

                                {Array.isArray(
                                  (
                                    card.fields as {
                                      secondaryContent?: SecondaryContent[];
                                    }
                                  )?.secondaryContent,
                                ) &&
                                  (
                                    card.fields as {
                                      secondaryContent?: SecondaryContent[];
                                    }
                                  ).secondaryContent!.length > 0 && (
                                    <div className="contact-list mt-4">
                                      {(
                                        card.fields as {
                                          secondaryContent?: SecondaryContent[];
                                        }
                                      ).secondaryContent!.map(
                                        (
                                          contactCard: SecondaryContent,
                                          idx: number,
                                        ) => (
                                          <div
                                            key={contactCard.sys?.id || idx}
                                            className="contact-item"
                                          >
                                            {(() => {
                                              const iconUrl = getSafeImageSrc(
                                                contactCard.fields?.icons?.[0]
                                                  ?.fields?.icon?.fields?.file
                                                  ?.url,
                                              );
                                              const iconAlt =
                                                contactCard.fields?.icons?.[0]
                                                  ?.fields?.icon?.fields
                                                  ?.title || "";
                                              const title =
                                                contactCard.fields?.title ||
                                                contactCard.fields?.icons?.[0]
                                                  ?.fields?.text;

                                              return (
                                                <div className="contact-item-body">
                                                  {iconUrl && (
                                                    <span className="rich-inline-icon">
                                                      <Image
                                                        src={iconUrl}
                                                        alt={iconAlt}
                                                        width={SIZE.thirtySix}
                                                        height={SIZE.thirtySix}
                                                        className="img-fluid"
                                                      />
                                                    </span>
                                                  )}
                                                  {title && (
                                                    <div className="contact-item-title">
                                                      {title}
                                                    </div>
                                                  )}
                                                  {contactCard.fields
                                                    ?.subTitle && (
                                                    <div className="contact-item-details">
                                                      {documentToReactComponents(
                                                        contactCard.fields
                                                          .subTitle,
                                                        richTextOptions,
                                                      )}
                                                    </div>
                                                  )}
                                                </div>
                                              );
                                            })()}
                                          </div>
                                        ),
                                      )}
                                    </div>
                                  )}
                              </div>
                            </div>
                          ),
                        )}
                      </div>
                    )}
                    {otherWaysSection?.secondaryContent && (
                      <div className="text-body min-text fg-section">
                        <div>
                          {documentToReactComponents(
                            otherWaysSection?.secondaryContent,
                            richTextOptions,
                          )}
                        </div>
                      </div>
                    )}

                    {stateFilteredCards.length === 0 && selectedState && (
                      <div className="alert alert-info mt-4">
                        {UITexts.noOptions} {selectedState}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* More Documents Tab */}
              {moreDocumentsSection && (
                <div
                  className={`tab-pane fade ${
                    activeTab === moreDocumentsSection?.slug
                      ? "show active"
                      : ""
                  }`}
                  id={UITexts.moredocumentcontent}
                  role="tabpanel"
                  aria-labelledby={UITexts.moredocumenttab}
                >
                  <div>
                    {/* Tab Description */}
                    {moreDocumentsSection?.description && (
                      <div className="text-blue fs-4 fw-semibold  mb-5 mt-5">
                        {documentToReactComponents(
                          moreDocumentsSection?.description,
                          richTextOptions,
                        )}
                      </div>
                    )}

                    {/* Primary Content */}
                    {(moreDocumentsSection as { primaryContent?: Document })
                      ?.primaryContent && (
                      <div className="card text-body min-text dropdown-background border-0">
                        <div>
                          {documentToReactComponents(
                            (
                              moreDocumentsSection as {
                                primaryContent?: Document;
                              }
                            ).primaryContent!,
                            richTextOptions,
                          )}
                        </div>
                      </div>
                    )}

                    {documentCards.length > 0 && (
                      <div className="row gap-4 mt-4">
                        {documentCards.map(
                          (action: CardData, index: number) => (
                            <div
                              key={`doc-${index}-${action.sys?.id || "unknown"}`}
                              className="col-12"
                            >
                              <div className="rounded-3 p-4 card-background h-100 text-primary link-element">
                                <div>{renderActionButton(action)}</div>
                              </div>
                            </div>
                          ),
                        )}
                      </div>
                    )}

                    {documentCards.length === 0 && selectedMedicaid && (
                      <div className="alert alert-info mt-4">
                        {UITexts.noDocumentsAvailable}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
};
export default DropdownFormWithContent;
