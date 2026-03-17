"use client";

import { useState, useMemo, useRef, useEffect } from "react";
import { documentToReactComponents } from "@contentful/rich-text-react-renderer";
import CommonPdfCard from "@/components/CommonPdfCard";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faChevronDown,
  faMagnifyingGlass,
} from "@fortawesome/free-solid-svg-icons";
import { Block, Inline, INLINES } from "@contentful/rich-text-types";
import "@/styles/DocumentsByLanguage.css";

import {
  DocumentsByLanguageProps,
  Links,
  StateReference,
  LinkSection,
  IconEntry,
  CardEntry,
} from "@/types/documentsByLanguage.types";
import Image from "next/image";
import { getLinkTarget, getSafeImageSrc } from "@/utils/commonHelper";
import { SIZE, UITexts } from "@/utils/constants";
import { getPdfUrl } from "@/utils/getPdfUrl";

const options = {
  renderNode: {
    [INLINES.EMBEDDED_ENTRY]: (node: Block | Inline) => {
      const fields = node.data.target.fields;
      if (!fields?.icon?.fields?.file?.url) return null;
      const ImageSrc = fields.icon.fields.file.url;

      return (
        <span className="info-inline-icon">
          <Image
            src={getSafeImageSrc(ImageSrc)}
            alt={fields.icon.fields.title}
            width={SIZE.twentyFour}
            height={SIZE.twentyFour}
          />
        </span>
      );
    },
  },
};

export default function DocumentsByLanguageLayout({
  data,
}: Readonly<DocumentsByLanguageProps>) {
  const [selectedLanguage, setSelectedLanguage] = useState<string | undefined>(
    undefined,
  );
  const [open, setOpen] = useState<boolean>(false);
  const [searchTerm, setSearchTerm] = useState<string>("");

  const dropdownRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const optionRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const { title, linkSection = [], bulletPoints = [] } = data;

  const nationalSection = linkSection.find(
    (sec: LinkSection) => sec?.fields?.layout === "link-section-layout-1",
  );
  const stateSection = linkSection.find(
    (sec: LinkSection) => sec?.fields?.layout === "link-section-layout-2",
  );

  const buttonRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLUListElement>(null);
  const isPrintableKey = (
    key: string,
    altKey: boolean,
    ctrlKey: boolean,
    metaKey: boolean,
  ) => key.length === 1 && !altKey && !ctrlKey && !metaKey;

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Node;

      if (
        buttonRef.current?.contains(target) ||
        menuRef.current?.contains(target)
      ) {
        return;
      }
      setOpen(false);
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    if (!open) return;
    const id = requestAnimationFrame(() => {
      searchInputRef.current?.focus();
    });
    return () => cancelAnimationFrame(id);
  }, [open]);

  const availableLanguages = useMemo(() => {
    return bulletPoints
      .map((lang: string) => lang.toLowerCase())
      .sort((a, b) => a.localeCompare(b, undefined, { sensitivity: "base" }));
  }, [bulletPoints]);

  const filteredLanguages = useMemo(() => {
    if (!searchTerm) return availableLanguages;
    const normalizedSearch = searchTerm.toLowerCase();
    return availableLanguages.filter((lang) =>
      lang.toLowerCase().startsWith(normalizedSearch),
    );
  }, [availableLanguages, searchTerm]);

  const selectedLanguageNormalized =
    selectedLanguage ??
    (availableLanguages.includes(UITexts.language)
      ? UITexts.language
      : (availableLanguages[0] ?? UITexts.language));

  const focusOption = (index: number) => {
    if (!filteredLanguages.length) return;
    const clampedIndex = Math.max(
      0,
      Math.min(index, filteredLanguages.length - 1),
    );
    optionRefs.current[clampedIndex]?.focus();
  };

  if (!data) {
    return null;
  }

  const filterLinksByLanguage = (linksArray: Links[]): Links[] => {
    return linksArray?.filter((lnk: Links) => {
      const linkLang = lnk?.fields?.languageToggle?.toLowerCase();
      return linkLang === selectedLanguageNormalized;
    });
  };
  //render pdf alphabetically
  const sortAlphabetically = (links: Links[]) => {
    return [...links].sort((a, b) =>
      (a.fields.title || "").localeCompare(b.fields.title || "", undefined, {
        sensitivity: "base",
      }),
    );
  };

  // Sort state references alphabetically by title
  const sortStateReferencesAlphabetically = (stateRefs: StateReference[]) => {
    return [...stateRefs].sort((a, b) =>
      (a.fields?.title || "").localeCompare(b.fields?.title || "", undefined, {
        sensitivity: "base",
      }),
    );
  };

  const filteredNationalLinks = nationalSection
    ? sortAlphabetically(
        filterLinksByLanguage(nationalSection.fields.links as Links[]),
      )
    : [];

  const hasStateFormsInSelectedLanguage = stateSection
    ? (stateSection.fields.links as StateReference[]).some(
        (stateRef: StateReference) =>
          stateRef?.fields?.links?.some(
            (pdf: Links) =>
              pdf?.fields?.languageToggle?.toLowerCase() ===
              selectedLanguageNormalized,
          ),
      )
    : false;
  const hasAnyFormsInSelectedLanguage =
    filteredNationalLinks.length > 0 || hasStateFormsInSelectedLanguage;
  const errorIconFields = data.icons?.[0]?.fields;
  const errorIconUrl = errorIconFields?.icon?.fields?.file?.url;

  const getIconBySlug = (
    icons: IconEntry[],
    slug: string,
  ): string | undefined => {
    const icon = icons.find((i: IconEntry) => i.fields?.slug === slug);
    return icon?.fields?.icon?.fields?.file?.url;
  };

  const icons = data?.icons || [];

  const iconLeft = getIconBySlug(icons, "pdf-icon");

  const iconRight =
    getIconBySlug(icons, "form-icon") || getIconBySlug(icons, "pdficon");

  return (
    <div className="container-xxl mb-md-5 pb-md-5 partner-doc-page">
      <div className="px-md-3 px-1">
        {title && <h1 className="text-primary mb-4 page-heading">{title}</h1>}
        {data?.description && (
          <div className=" mt-3 description text-body">
            {documentToReactComponents(data?.description)}
          </div>
        )}
        <div className="card-bgcolor border px-4 py-3 rounded-2 first-gap d-flex flex-column">
          {data?.subTitle && (
            <div className="mb-0 fw-semibold fs-4 sub-heading text-primary address-content">
              {documentToReactComponents(data?.subTitle)}
            </div>
          )}

          {data?.primaryContent && (
            <div className="mb-0 primary-heading text-body">
              {documentToReactComponents(data?.primaryContent)}
            </div>
          )}

          {/*language dropdown */}
          <span
            ref={dropdownRef}
            className="position-relative d-inline-block w-100 doc-lang-dropdown"
          >
            <button
              ref={buttonRef}
              type="button"
              aria-expanded={open}
              onClick={(e) => {
                e.stopPropagation();
                setOpen(!open);
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  setOpen((prev) => !prev);
                } else if (e.key === "ArrowDown") {
                  e.preventDefault();
                  setOpen(true);
                  requestAnimationFrame(() => {
                    focusOption(0);
                  });
                } else if (e.key === "ArrowUp") {
                  e.preventDefault();
                  setOpen(true);
                  requestAnimationFrame(() => {
                    focusOption(filteredLanguages.length - 1);
                  });
                } else if (
                  isPrintableKey(e.key, e.altKey, e.ctrlKey, e.metaKey)
                ) {
                  e.preventDefault();
                  setOpen(true);
                  setSearchTerm(e.key);
                  requestAnimationFrame(() => {
                    searchInputRef.current?.focus();
                    searchInputRef.current?.setSelectionRange(1, 1);
                  });
                }
              }}
              className="btn d-flex justify-content-between align-items-center bg-white rounded-3 px-3 dropdown-section gap-4 "
            >
              <span>
                {selectedLanguageNormalized &&
                  selectedLanguageNormalized.charAt(0).toUpperCase() +
                    selectedLanguageNormalized.slice(1)}
              </span>
              <FontAwesomeIcon
                icon={faChevronDown}
                className="dropdown-chevron"
              />
            </button>

            {open && (
              <ul
                ref={menuRef}
                className="dropdown-menu show d-block position-absolute mt-2 doc-lang-dropdown-menu"
              >
                <li className="px-3 py-2">
                  <div className="position-relative">
                    <FontAwesomeIcon
                      icon={faMagnifyingGlass}
                      className="position-absolute top-50 start-0 translate-middle-y ms-3 text-muted"
                    />
                    <input
                      ref={searchInputRef}
                      className="form-control ps-5"
                      placeholder=""
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      onClick={(e) => e.stopPropagation()}
                      onKeyDown={(e) => {
                        if (e.key === "ArrowDown") {
                          e.preventDefault();
                          focusOption(0);
                        } else if (e.key === "ArrowUp") {
                          e.preventDefault();
                          focusOption(filteredLanguages.length - 1);
                        } else if (e.key === "Enter") {
                          e.preventDefault();
                          if (filteredLanguages?.length > 0) {
                            // filter language based on search
                            const firstLang = filteredLanguages[0];
                            setSelectedLanguage(firstLang);
                            setOpen(false);
                            setSearchTerm("");
                          }
                        } else if (e.key === "Escape") {
                          e.preventDefault();
                          setOpen(false);
                          setSearchTerm("");
                          buttonRef.current?.focus();
                        }
                      }}
                    />
                  </div>
                </li>

                {filteredLanguages?.length > 0 ? (
                  filteredLanguages?.map((lang, index) => (
                    <li key={lang}>
                      <button
                        type="button"
                        className={`dropdown-item ${lang === selectedLanguageNormalized ? "active" : ""}`}
                        ref={(el) => {
                          optionRefs.current[index] = el;
                        }}
                        onClick={() => {
                          setSelectedLanguage(lang);
                          setOpen(false);
                          setSearchTerm("");
                        }}
                        onKeyDown={(e) => {
                          if (e.key === "ArrowDown") {
                            e.preventDefault();
                            focusOption(index + 1);
                          } else if (e.key === "ArrowUp") {
                            e.preventDefault();
                            if (index === 0) {
                              searchInputRef.current?.focus();
                            } else {
                              focusOption(index - 1);
                            }
                          } else if (e.key === "Enter" || e.key === " ") {
                            e.preventDefault();
                            setSelectedLanguage(lang);
                            setOpen(false);
                            setSearchTerm("");
                            buttonRef.current?.focus();
                          } else if (e.key === "Escape") {
                            e.preventDefault();
                            setOpen(false);
                            setSearchTerm("");
                            buttonRef.current?.focus();
                          }
                        }}
                        aria-pressed={lang === selectedLanguageNormalized}
                      >
                        {lang?.charAt(0).toUpperCase() + lang?.slice(1)}
                      </button>
                    </li>
                  ))
                ) : (
                  <li className="px-3 py-2 text-muted">
                    {UITexts?.noLanguagesFound}
                  </li>
                )}
              </ul>
            )}
          </span>
        </div>
        {/*error message if no pdf exists */}
        {!hasAnyFormsInSelectedLanguage &&
          data?.icons &&
          data.icons.length > 0 && (
            <div className="mt-4 p-2 text-danger rounded d-flex  justify-content-center align-items-center gap-3 error-message">
              {data?.icons[0]?.fields?.icon?.fields?.file?.url && (
                <Image
                  src={getSafeImageSrc(errorIconUrl)}
                  alt={data?.icons[0]?.fields?.icon?.fields?.title || ""}
                  width={SIZE.thirty}
                  height={SIZE.thirty}
                />
              )}
              {data?.icons[0]?.fields?.text && (
                <div className="mt-2">
                  {typeof data?.icons[0]?.fields?.text === "string"
                    ? `${data?.icons[0]?.fields?.text} ${
                        selectedLanguageNormalized?.charAt(0).toUpperCase() +
                        selectedLanguageNormalized?.slice(1)
                      } language`
                    : documentToReactComponents(data?.icons[0]?.fields?.text)}
                </div>
              )}
            </div>
          )}
        {/* National forms*/}
        {nationalSection && filteredNationalLinks?.length > 0 && (
          <div className="mt-4">
            <h2 className=" form-title text-primary">
              {nationalSection?.fields?.title}
            </h2>

            <ul className="list-unstyled">
              {filteredNationalLinks?.map((lnk: Links, idx: number) => {
                const item = lnk?.fields;
                const fileName = item?.files?.fields?.file?.fileName;
                return (
                  <CommonPdfCard
                    key={`${item.title}-${idx}`}
                    url={fileName ? getPdfUrl(fileName) : item?.url}
                    title={item?.title ?? ""}
                    leftIcon={iconLeft}
                    rightIcon={iconRight}
                  />
                );
              })}
            </ul>
          </div>
        )}
        {/* State forms */}
        {stateSection && hasStateFormsInSelectedLanguage && (
          <div className="state-title">
            <p className="form-title text-primary">
              {stateSection?.fields?.title}
            </p>

            {sortStateReferencesAlphabetically(
              stateSection?.fields?.links as StateReference[],
            ).map((stateRef: StateReference) => {
              const state = stateRef?.fields;
              if (!state) return null;

              const filteredPDFs = sortAlphabetically(
                (state?.links || []).filter(
                  (pdf: Links) =>
                    pdf?.fields?.languageToggle?.toLowerCase() ===
                    selectedLanguageNormalized,
                ),
              );

              if (filteredPDFs?.length === 0) return null;

              return (
                <div key={stateRef.sys.id} className="mb-4">
                  <p className="mb-3 state-name">{state?.title}</p>

                  {filteredPDFs?.map((pdf: Links) => {
                    const f = pdf?.fields;
                    const fileName = f?.files?.fields?.file?.fileName;
                    return (
                      <a
                        key={f?.files?.fields?.file?.url || f?.url}
                        href={fileName ? getPdfUrl(fileName) : f.url}
                        target={getLinkTarget()}
                        className="text-decoration-none d-block"
                      >
                        <div className="pdf-cards rounded d-flex align-items-center form-bgcolor lang-pdf ">
                          {iconLeft && (
                            <Image
                              src={iconLeft}
                              alt={f.title ?? UITexts.icon}
                              width={SIZE.thirtySix}
                              height={SIZE.thirtySix}
                              className="me-3"
                            />
                          )}
                          <span className="text-primary newsletter-title link-element">
                            {f.title}
                          </span>

                          {iconRight && (
                            <Image
                              src={iconRight}
                              alt={f.title ?? UITexts.icon}
                              width={SIZE.twenty}
                              height={SIZE.twenty}
                              className="ms-2"
                            />
                          )}
                        </div>
                      </a>
                    );
                  })}
                </div>
              );
            })}
          </div>
        )}

        {/* Card section */}
        {data?.cards && data.cards.length > 0 && (
          <div className="mt-md-4">
            {data.cards.map((card: CardEntry) => {
              const fields = card?.fields;
              if (!fields) return null;

              return (
                <div key={card.sys.id} className="card-description mb-3">
                  {fields.title && (
                    <p className="fw-semibold text-body grievance-title">
                      {fields.title}
                    </p>
                  )}

                  {fields.subTitle && (
                    <div className="rich-content grievance-desc">
                      {documentToReactComponents(fields.subTitle, options)}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* Secondary content */}
        {hasAnyFormsInSelectedLanguage && data?.secondaryContent && (
          <div className="mt-4 secondary-description text-muted">
            {documentToReactComponents(data?.secondaryContent, options)}
          </div>
        )}
      </div>
    </div>
  );
}
