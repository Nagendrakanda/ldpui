"use client";
import { useState, useMemo, useEffect, useRef, useCallback } from "react";
import Image from "next/image";
import { documentToReactComponents } from "@contentful/rich-text-react-renderer";
import {
  PartnerSitesLayoutProps,
  SectionLink,
  LinkSection,
} from "@/types/partnerSitesLayout.types";
import "@/styles/PartnerSitesLayout.css";
import { Document } from "@contentful/rich-text-types";
import { SIZE, UITexts } from "@/utils/constants";
import { getSafeImageSrc } from "@/utils/commonHelper";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faChevronDown } from "@fortawesome/free-solid-svg-icons";

export default function PartnerSitesLayout({
  data,
}: Readonly<PartnerSitesLayoutProps>) {
  const [mobileOpen, setMobileOpen] = useState<boolean>(false);
  const mobileDropdownRef = useRef<HTMLUListElement>(null);
  const mobileTypeaheadRef = useRef("");
  const mobileTypeaheadTimeoutRef = useRef<ReturnType<
    typeof setTimeout
  > | null>(null);

  const { title = "", subTitle = "", linkSection = [], icons = [] } = data;

  /*External link icon*/
  const externalIcon = getSafeImageSrc(
    icons?.[0]?.fields?.icon?.fields?.file?.url,
  );

  /*Tabs*/
  const [activeTab, setActiveTab] = useState<string>(
    linkSection[0]?.fields?.slug ?? "",
  );
  const [page, setPage] = useState<number>(1);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [page]);

  const handleMobileTypeahead = useCallback((key: string) => {
    if (key?.length !== 1) return;
    const list = mobileDropdownRef.current;
    if (!list) return;
    const items = Array.from(
      list.querySelectorAll<HTMLButtonElement>("[data-search]"),
    );
    if (items.length === 0) return;

    mobileTypeaheadRef.current = `${mobileTypeaheadRef.current}${key.toLowerCase()}`;
    if (mobileTypeaheadTimeoutRef.current) {
      globalThis.clearTimeout(mobileTypeaheadTimeoutRef.current);
    }
    mobileTypeaheadTimeoutRef.current = globalThis.setTimeout(() => {
      mobileTypeaheadRef.current = "";
    }, 500);

    const match = items.find((item) =>
      (item.dataset.search ?? item.textContent ?? "")
        .trim()
        .toLowerCase()
        .startsWith(mobileTypeaheadRef.current),
    );
    if (match) {
      match.focus();
    }
  }, []);

  /*Rich text helper */
  const renderRich = (value?: string | Document) => {
    if (!value) return null;
    if (typeof value === "string") {
      return value;
    }
    return documentToReactComponents(value);
  };

  /*Cards per tab */
  const cards = useMemo<SectionLink[]>(() => {
    if (activeTab === "all-programs") {
      return linkSection.flatMap((section) => section.fields?.links ?? []);
    }

    const tab = linkSection.find(
      (section) => section.fields?.slug === activeTab,
    );

    return tab?.fields?.links ?? [];
  }, [activeTab, linkSection]);

  /*Pagination logic*/
  const itemsPerPage = 12;
  const totalPages = Math.ceil(cards.length / itemsPerPage);

  const paginatedCards = useMemo<SectionLink[]>(() => {
    const start = (page - 1) * itemsPerPage;
    return cards.slice(start, start + itemsPerPage);
  }, [cards, page]);
  if (!data) return null;

  const activeSection = linkSection?.find((s) => s.fields?.slug === activeTab);

  return (
    <div className="container-xxl pb-5">
      <div className="mt-4 mb-0 mb-md-5 pb-5 px-1 px-md-3">
        {title && <h2 className="state-page-title mb-3">{title}</h2>}
        {subTitle && (
          <div className="state-page-subtitle mb-4">{renderRich(subTitle)}</div>
        )}
        {/* MOBILE TABS */}
        <div className="d-block d-md-none position-relative mobile-tabs">
          <button
            type="button"
            className="btn w-100 text-start d-flex justify-content-between align-items-center mobile-dropdown-btn field-styles"
            onClick={() => setMobileOpen((prev) => !prev)}
            onKeyDown={(e) => {
              if (e.key.length === 1) {
                setMobileOpen(true);
                requestAnimationFrame(() => handleMobileTypeahead(e.key));
              }
            }}
          >
            <span>
              {
                linkSection.find((s) => s.fields?.slug === activeTab)?.fields
                  ?.title
              }
            </span>
            <FontAwesomeIcon
              icon={faChevronDown}
              className={`mobile-dropdown-icon ${mobileOpen ? "open" : ""}`}
            />
          </button>

          {mobileOpen && (
            <ul
              ref={mobileDropdownRef}
              role="menu"
              className="list-group w-100 shadow-sm mt-1 z-3 border"
              onKeyDown={(e) => {
                if (e.key === "Escape") {
                  setMobileOpen(false);
                } else if (e.key.length === 1) {
                  handleMobileTypeahead(e.key);
                }
              }}
            >
              {linkSection?.map(({ fields }) => (
                <li key={fields.slug} className="list-group-item p-0 bg-white">
                  <button
                    type="button"
                    className={`list-group-item list-group-item-action bg-white ${
                      activeTab === fields.slug ? "text-primary" : "text-dark"
                    }`}
                    data-search={fields.title}
                    onClick={() => {
                      setActiveTab(fields?.slug);
                      setPage(1);
                      setMobileOpen(false);
                    }}
                  >
                    {fields.title}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
        {/* DESKTOP TABS */}
        <ul className="nav nav-tabs state-tabs d-none d-md-flex bottom-spacing">
          {linkSection?.map((tab: LinkSection) => {
            const { fields } = tab;
            if (!fields?.slug) return null;

            return (
              <li className="nav-item p-0" key={fields.slug}>
                <button
                  type="button"
                  className={`nav-link tabs-title ${activeTab === fields.slug ? "active" : ""}`}
                  onClick={() => {
                    setActiveTab(fields?.slug);
                    setPage(1);
                  }}
                >
                  {fields.title}
                </button>
              </li>
            );
          })}
        </ul>

        {/* Tab Description */}
        {activeSection?.fields?.description && (
          <div className="text-body fw-normal tab-description ps-1">
            {renderRich(activeSection.fields.description)}
          </div>
        )}

        {/* Cards */}
        <div className="row state-card-row">
          {paginatedCards.map(({ fields }) => {
            const logoUrl =
              getSafeImageSrc(
                fields.icons?.[0]?.fields?.icon?.fields?.file?.url,
              ) || getSafeImageSrc(fields.image?.fields?.file?.url);

            return (
              <div key={fields.title} className="col-12 col-md-6 col-lg-4">
                <a
                  href={fields.url}
                  target="_blank"
                  rel={UITexts.noopenerNoreferrer}
                  className="state-partner-card text-decoration-none position-relative"
                >
                  {/* External icon */}
                  {externalIcon && (
                    <Image
                      src={externalIcon}
                      alt={UITexts.externalLink}
                      width={SIZE.twentyFour}
                      height={SIZE.twentyFour}
                      className="position-absolute top-0 end-0 m-3"
                    />
                  )}

                  {/* Logo */}
                  <div className="state-partner-logo mb-2">
                    {logoUrl ? (
                      <Image
                        src={logoUrl}
                        alt={fields.title}
                        width={SIZE.oneEightySeven}
                        height={SIZE.fortyEight}
                        // className="img-fluid"
                      />
                    ) : (
                      <div>{UITexts.logo}</div>
                    )}
                  </div>

                  <div className="border-top my-3 border-1"></div>

                  <div className="state-partner-text text-truncate">
                    <p
                      className=" customh6 state-partner-title mb-1 text-truncate"
                      title={fields.title}
                    >
                      {fields.title}
                    </p>

                    {fields.subTitle && (
                      <p className="state-partner-subtitle  mb-0">
                        {fields.subTitle}
                      </p>
                    )}
                  </div>
                </a>
              </div>
            );
          })}
        </div>

        {totalPages > 1 && (
          <div className="d-flex mt-4">
            <ul className="pagination gap-2 mb-0">
              {Array.from({ length: totalPages }, (_, i) => i + 1).map(
                (item) => {
                  const isActive = page === item;

                  return (
                    <li key={item} className="page-item">
                      <button
                        type="button"
                        onClick={() => setPage(item)}
                        className={`page-link d-flex align-items-center justify-content-center 
                rounded-3 fw-semibold shadow-none
                ${isActive ? "custom-page-active text-primary" : "text-secondary"}
              `}
                      >
                        {item}
                      </button>
                    </li>
                  );
                },
              )}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}
