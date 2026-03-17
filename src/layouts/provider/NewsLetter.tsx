"use client";

import { useState, useRef, useEffect } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faChevronDown } from "@fortawesome/free-solid-svg-icons";
import "@/styles/NewsLetter.css";
import { Card, NewsLetterProps } from "@/types/newsLetter.types";
import CommonFormCard from "@/components/CommonPdfCard";

export default function NewsLetter({ data }: Readonly<NewsLetterProps>) {
  const newslettersRaw = data.cards || [];
  const filterTitle = data.title || "";

  const newsletters = newslettersRaw.map((card: Card) => {
    const actions = card.fields.actions || [];
    return {
      year: card.fields.slug ?? card.fields.title ?? "",
      addLink: actions.map((a) => ({
        label: a.fields.title,
        url: a.fields.url || a.fields?.files?.fields.file.url || a.fields.slug,
        fileName: a.fields?.files?.fields.file.fileName,
        isInternal: a.fields.isInternal === true,
      })),
      icons: (card.fields.icons || []).map((ic) => ({
        url: ic?.fields?.icon?.fields?.file?.url,
        title: ic?.fields?.icon?.fields?.title,
      })),
    };
  });
  const years = newsletters
    .map((n) => n.year)
    .sort((a, b) => Number(b) - Number(a));
  const initialYear = years[0];

  const [selectedYear, setSelectedYear] = useState(initialYear);
  const [showDropdown, setShowDropdown] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const optionRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const typeaheadRef = useRef("");
  const typeaheadTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const filtered = newsletters.filter((item) => item.year === selectedYear);

  const toggleDropdown = () => setShowDropdown((prev) => !prev);

  const handleSelectYear = (year: string) => {
    setSelectedYear(year);
    setShowDropdown(false);
  };

  const focusOption = (index: number) => {
    if (!years.length) return;
    const clampedIndex = Math.max(0, Math.min(index, years.length - 1));
    optionRefs.current[clampedIndex]?.focus();
  };

  const handleTypeahead = (key: string) => {
    if (key.length !== 1 || !years.length) return;
    typeaheadRef.current = `${typeaheadRef.current}${key.toLowerCase()}`;
    if (typeaheadTimeoutRef.current) {
      globalThis.clearTimeout(typeaheadTimeoutRef.current);
    }
    typeaheadTimeoutRef.current = globalThis.setTimeout(() => {
      typeaheadRef.current = "";
    }, 500);

    const matchIndex = years.findIndex((year) => {
      const normalizedYear = year.toLowerCase();
      const shortYear = normalizedYear.slice(-2);
      return (
        normalizedYear.startsWith(typeaheadRef.current) ||
        shortYear.startsWith(typeaheadRef.current)
      );
    });
    if (matchIndex >= 0) {
      focusOption(matchIndex);
    }
  };

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(e.target as Node)
      ) {
        setShowDropdown(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    return () => {
      if (typeaheadTimeoutRef.current) {
        globalThis.clearTimeout(typeaheadTimeoutRef.current);
      }
    };
  }, []);

  return (
    <div className="container-xxl ">
      <div className="px-md-3 px-1 newsletter-section">
        <label className="mb-2 d-block filter-title-style">{filterTitle}</label>

        {/* Dropdown */}
        <div className="dropdown-wrapper" ref={dropdownRef}>
          <button
            type="button"
            className="dropdown-triggers d-flex justify-content-between align-items-center rounded-3"
            onClick={toggleDropdown}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                setShowDropdown(true);
                requestAnimationFrame(() => focusOption(0));
                return;
              }

              if (e.key === "ArrowDown") {
                e.preventDefault();
                setShowDropdown(true);
                requestAnimationFrame(() => focusOption(0));
                return;
              }

              if (e.key.length === 1) {
                e.preventDefault();
                setShowDropdown(true);
                requestAnimationFrame(() => handleTypeahead(e.key));
              }
            }}
          >
            <span className="text-primary year-title">{selectedYear}</span>
            <FontAwesomeIcon
              icon={faChevronDown}
              className={`chevron ${
                showDropdown ? "chevron-rotated" : ""
              } text-body`}
            />
          </button>

          {showDropdown && (
            <ul className="dropdown-menu-custom border rounded-3 bg-white list-unstyled mt-1 p-0">
              {years.map((year, index) => (
                <li key={year}>
                  <button
                    onClick={() => handleSelectYear(year)}
                    className={`dropdown-item w-100 text-start px-3 py-2  border-0 ${
                      selectedYear === year
                        ? "subnavbar-dropdown-item-active"
                        : ""
                    }`}
                    data-search={year}
                    ref={(el) => {
                      optionRefs.current[index] = el;
                    }}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        handleSelectYear(year);
                        return;
                      }
                      if (e.key === "ArrowDown") {
                        e.preventDefault();
                        focusOption(index + 1);
                        return;
                      }
                      if (e.key === "ArrowUp") {
                        e.preventDefault();
                        focusOption(index - 1);
                        return;
                      }
                      if (e.key === "Escape") {
                        e.preventDefault();
                        setShowDropdown(false);
                        return;
                      }
                      if (e.key.length === 1) {
                        e.preventDefault();
                        handleTypeahead(e.key);
                      }
                    }}
                  >
                    {year}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Newsletter Cards */}
        <div className="p-0">
          {filtered.map((newsletter) =>
            newsletter.addLink.map((link, idx) => (
              <CommonFormCard
                key={`${newsletter.year}-${idx}`}
                url={`/resources/documents/${link.fileName}`}
                title={link.label}
                leftIcon={newsletter.icons?.[0]?.url}
                rightIcon={newsletter.icons?.[1]?.url}
              />
            )),
          )}
        </div>
      </div>
    </div>
  );
}
