"use client";

import { useCallback, useEffect, useState } from "react";
import { useSearchParams, useRouter, usePathname } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import "@/styles/Search.css";
import {
  contentfulConstants,
  ENDPOINTS,
  SearchTexts,
  SIZE,
  UITexts,
} from "@/utils/constants";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faSearch } from "@fortawesome/free-solid-svg-icons";
import { getPaginationRange, getSafeImageSrc } from "@/utils/commonHelper";
import {
  SearchApiResponse,
  SearchContentResult,
  SearchFileResult,
  SearchLayoutProps,
} from "@/types/searchLayout.types";
import { logApiError } from "@/services/formSubmit.service";

export default function SearchLayout({ data }: Readonly<SearchLayoutProps>) {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const isShopPlans = pathname?.includes("/shop-plans") ?? false;

  const sanitizeSearchTerm = (value: string): string => {
    const normalizedValue = value
      .replaceAll("+", " ")
      .replaceAll(/\s+/g, " ")
      .trim();

    return normalizedValue
      .replace(/^(?:https?|htts?):\/\//i, "")
      .replace(/^www\./i, "")
      .replace(/\/+$/, "")
      .trim();
  };

  const rawKeyword = searchParams.get("q") || "";
  const keyword = sanitizeSearchTerm(rawKeyword);
  const [contentResults, setContentResults] = useState<SearchContentResult[]>(
    [],
  );
  const [fileResults, setFileResults] = useState<SearchFileResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [searchInput, setSearchInput] = useState(keyword);
  const resultsPerPage = 10;

  const personas = (data?.bulletPoints as string[] | undefined) || [];

  const handleSearch = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      if (!keyword) {
        setContentResults([]);
        setFileResults([]);
        setCurrentPage(1);
        return;
      }

      const response = await fetch(
        `${ENDPOINTS.search}?q=${encodeURIComponent(keyword).replaceAll("%20", "+")}`,
        {
          method: "GET",
          cache: "no-store",
        },
      );

      if (!response.ok) {
        throw new Error(`Search API request failed: ${response.status}`);
      }

      const responseData: unknown = await response.json();

      if (Array.isArray(responseData)) {
        setContentResults(responseData as SearchContentResult[]);
        setFileResults([]);
        setCurrentPage(1);
        return;
      }

      const searchResults = (responseData || {}) as SearchApiResponse;
      setContentResults(
        Array.isArray(searchResults.content) ? searchResults.content : [],
      );
      setFileResults(
        Array.isArray(searchResults.files) ? searchResults.files : [],
      );
      setCurrentPage(1);
    } catch (err) {
      setError(SearchTexts.searchFailed);
      void logApiError(err, "SearchLayout - handleSearch", { keyword });
      setContentResults([]);
      setFileResults([]);
    } finally {
      setLoading(false);
    }
  }, [keyword]);

  useEffect(() => {
    setSearchInput(keyword);
    if (keyword.trim().length > 0) {
      void handleSearch();
    } else {
      setContentResults([]);
      setFileResults([]);
      setCurrentPage(1);
    }
  }, [keyword, handleSearch]);

  useEffect(() => {
    if (!rawKeyword) {
      return;
    }

    const sanitizedFromUrl = sanitizeSearchTerm(rawKeyword);
    if (sanitizedFromUrl === rawKeyword) {
      return;
    }

    const params = new URLSearchParams(searchParams.toString());
    if (sanitizedFromUrl) {
      params.set("q", sanitizedFromUrl);
    } else {
      params.delete("q");
    }

    const nextQuery = params.toString();
    router.replace(nextQuery ? `/search?${nextQuery}` : "/search");
  }, [rawKeyword, router, searchParams]);

  const handleSearchSubmit = (e: React.SyntheticEvent<HTMLFormElement>) => {
    e.preventDefault();
    const sanitizedSearchInput = sanitizeSearchTerm(searchInput);

    if (sanitizedSearchInput) {
      const encodedQuery = encodeURIComponent(sanitizedSearchInput).replaceAll(
        "%20",
        "+",
      );
      router.push(`/search?q=${encodedQuery}`);
    }
  };

  const getFileTypeDetails = (result: SearchFileResult) => {
    const contentType = result.contentType?.toLowerCase() || "";
    const fileName = result.fileName?.toLowerCase() || "";
    const extension = fileName.includes(".")
      ? fileName.split(".").pop() || ""
      : "";

    if (contentType === "application/pdf" || contentType.endsWith("/pdf")) {
      return { iconSrc: "/assets/images/pdf.svg", iconAlt: "pdf-icon" };
    }

    if (contentType.startsWith("video/") || extension === "mp4") {
      return { iconSrc: "/assets/images/MP4.svg", iconAlt: "mp4-icon" };
    }

    if (
      extension === "ppt" ||
      extension === "pptx" ||
      contentType.includes("powerpoint")
    ) {
      return { iconSrc: "/assets/images/PPT.svg", iconAlt: "ppt-icon" };
    }

    if (
      extension === "doc" ||
      extension === "docx" ||
      contentType.includes("word")
    ) {
      return {
        iconSrc: "/assets/images/document.svg",
        iconAlt: UITexts.linkIcon,
      };
    }

    if (
      extension === "xls" ||
      extension === "xlsx" ||
      extension === "csv" ||
      contentType.includes("excel") ||
      contentType.includes("spreadsheet")
    )
      return {
        iconSrc: "/assets/images/document.svg",
        iconAlt: UITexts.linkIcon,
      };

    return {
      iconSrc: "/assets/images/document.svg",
      iconAlt: UITexts.linkIcon,
    };
  };

  const transformSlugToPath = (slug: string): string => {
    const normalizedSlug = String(slug || "")
      .toLowerCase()
      .trim()
      .replace(/^https?:\/\/[^/]+/i, "")
      .replace(/^\/+/, "")
      .replace(/\/+$/, "");

    if (
      normalizedSlug === "" ||
      normalizedSlug === contentfulConstants.homePageSlug ||
      ""
    ) {
      return "/";
    }

    const normalizedPersonas = personas
      .map((persona) =>
        String(persona || "")
          .toLowerCase()
          .trim(),
      )
      .filter(Boolean);

    for (const persona of normalizedPersonas) {
      const variants = new Set<string>([persona]);

      if (persona.endsWith("s")) {
        variants.add(persona.slice(0, -1));
      } else {
        variants.add(`${persona}s`);
      }

      for (const variant of variants) {
        if (normalizedSlug === variant) {
          return `/${variant}`;
        }

        if (normalizedSlug.startsWith(`${variant}-`)) {
          const remainingPart = normalizedSlug.substring(variant.length + 1);
          return `/${variant}/${remainingPart}`;
        }
      }
    }

    return `/${normalizedSlug}`;
  };

  const getResultDescription = (result: SearchContentResult): string => {
    return result.metaDescription || result.metaTitle || "";
  };

  const getResultTitle = (result: SearchContentResult): string => {
    return result.title || result.metaTitle || "";
  };

  const getContentLink = (result: SearchContentResult) => {
    if (result.route) {
      return transformSlugToPath(result.route);
    }

    if (result.slug) {
      return transformSlugToPath(result.slug);
    }

    return "#";
  };

  const getFileLink = (result: SearchFileResult) => {
    if (result.fileName) {
      return `/resources/documents/${result.fileName}`;
    }

    if (result.url) {
      return result.url.startsWith("//") ? `https:${result.url}` : result.url;
    }

    return "#";
  };

  const getDisplayUrl = (path: string) => {
    const baseUrl =
      globalThis.window === undefined ? "" : globalThis.window.location.origin;

    if (!path || path === "#") {
      return "#";
    }

    if (path.startsWith("http://") || path.startsWith("https://")) {
      return path;
    }

    return `${baseUrl}${path}`;
  };

  const filteredContentResults = contentResults.filter((result) =>
    Boolean(result.title || result.metaTitle),
  );
  const filteredFileResults = fileResults.filter((result) =>
    Boolean(result.title),
  );

  const combinedResults = [
    ...filteredContentResults.map((result) => ({
      resultType: "content" as const,
      result,
    })),
    ...filteredFileResults.map((result) => ({
      resultType: "file" as const,
      result,
    })),
  ];

  const hasResults = combinedResults.length > 0;
  const totalPages = Math.ceil(combinedResults.length / resultsPerPage);
  const startIndex = (currentPage - 1) * resultsPerPage;
  const endIndex = startIndex + resultsPerPage;
  const currentResults = combinedResults.slice(startIndex, endIndex);

  const currentContentResults = currentResults
    .filter((item) => item.resultType === "content")
    .map((item) => item.result);

  const currentFileResults = currentResults
    .filter((item) => item.resultType === "file")
    .map((item) => item.result);

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
    globalThis.window?.scrollTo({ top: 0, behavior: "smooth" });
  };

  useEffect(() => {
    if (totalPages > 0 && currentPage > totalPages) {
      setCurrentPage(1);
    }
  }, [totalPages, currentPage]);

  const noResultsImage =
    data?.secondaryImage?.[0]?.fields?.file?.url ||
    data?.image?.[0]?.fields?.file?.url;

  const renderSearchState = () => {
    if (loading) {
      return (
        <div className="text-center py-5">
          <output className="spinner-border text-primary">
            <span className="visually-hidden">{SearchTexts.loading}</span>
          </output>
          <p className="mt-3 text-muted">{SearchTexts.searching}</p>
        </div>
      );
    }

    if (error) {
      return (
        <div className="alert alert-danger" role="alert">
          {error}
        </div>
      );
    }

    if (!keyword) {
      return (
        <div className="py-4 text-center text-md-start">
          <p className="text-muted">{SearchTexts.enterSearchTerm}</p>
        </div>
      );
    }

    if (!hasResults) {
      return (
        <div className="py-4 py-md-5 text-center">
          {noResultsImage && (
            <div className="mb-2">
              <Image
                src={getSafeImageSrc(noResultsImage)}
                alt={SearchTexts.noResultsImageAlt}
                width={SIZE.twoHundred}
                height={SIZE.twoHundred}
                className="mx-auto d-block image-fluid"
              />
            </div>
          )}
          {isShopPlans ? (
            <>
              <p className="customh3 fs-4 fw-semibold mb-2">
                {SearchTexts.noResultsTitle}
              </p>
              <p className="mb-2 text-break text-wrap">
                {SearchTexts.noResults} &quot;{keyword}&quot;{" "}
                {SearchTexts.tryDifferentKeywords}
              </p>
            </>
          ) : (
            <>
              <p className="customh3 fs-4 fw-semibold mb-2">
                {SearchTexts.noResultsTitleGeneral}
              </p>
              <p className="mb-2 text-break text-wrap">
                {SearchTexts.noResultsSupportGeneral}
              </p>
            </>
          )}
        </div>
      );
    }

    return null;
  };

  return (
    <section id="search-section" className="search-page-container">
      <div className="container-xxl">
        <div className="pt-2 pb-5 px-1 px-md-3">
          <div className="mb-4">
            <form onSubmit={handleSearchSubmit} className="mb-3">
              <div className="position-relative search-input-container">
                <input
                  type="text"
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  className="form-control search-input-field"
                  placeholder={SearchTexts.searchPlaceholder}
                />
                <button
                  type="submit"
                  className="btn search-submit-inside position-absolute"
                  aria-label={SearchTexts.searchAriaLabel}
                >
                  <FontAwesomeIcon
                    icon={faSearch}
                    className="search-icon-inside text-muted"
                  />
                </button>
              </div>
            </form>
          </div>

          {renderSearchState()}

          {!loading && !error && hasResults && (
            <div className="search-results-list">
              {keyword && (
                <p className=" mb-4 min-text">
                  {SearchTexts.displayingResultsFor}{" "}
                  <span className="fw-semibold text-primary">{keyword}</span>.
                </p>
              )}
                  {currentContentResults.length > 0 && (
                <div className="mb-4">
                    {currentContentResults.map((result) => {
                    const link = getContentLink(result);
                    const description = getResultDescription(result);

                    return (
                      <div
                        key={`${result.type}-${result.route || result.slug || result.title || result.metaTitle}`}
                        className="border-bottom pb-3 pb-md-4 mb-3 mb-md-4"
                      >
                        <h2 className="text-primary min-text fw-semibold mb-2 search-result-title">
                          {getResultTitle(result)}
                        </h2>
                        {description && (
                          <p className="text-body mb-2 small">
                            {description.length > 200
                              ? `${description.substring(0, 200)}...`
                              : description}
                          </p>
                        )}
                        <Link href={link} className="text-decoration-none">
                          <p className="mb-0 text-primary min-text text-decoration-underline">
                            {getDisplayUrl(link)}
                          </p>
                        </Link>
                      </div>
                    );
                  })}
                </div>
              )}

              {currentFileResults.length > 0 && (
                <div>
                  {currentFileResults.map((result) => {
                    const fileTypeDetails = getFileTypeDetails(result);
                    const link = getFileLink(result);

                    return (
                      <div
                        key={`file-${result.fileName || result.url || result.title}`}
                        className="border-bottom pb-3 pb-md-4 mb-3 mb-md-4"
                      >
                        <h2 className="text-primary min-text fw-semibold mb-2 search-result-title">
                          <Image
                            src={fileTypeDetails.iconSrc}
                            alt={fileTypeDetails.iconAlt || UITexts.image}
                            width={SIZE.thirty}
                            height={SIZE.thirty}
                            className="me-2 mb-1"
                          />
                          {result.title}
                        </h2>
                        <Link
                          href={link}
                          className="text-decoration-none"
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          <p className="mb-0 text-primary min-text text-decoration-underline">
                            {getDisplayUrl(link)}
                          </p>
                        </Link>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {!loading && !error && hasResults && totalPages > 1 && (
            <div className="d-flex mt-4">
              <ul className="pagination gap-2 mb-0">
                {getPaginationRange(currentPage, totalPages).map(
                  (item, index) => {
                    if (item === "...") {
                      return (
                        <li
                          key={`ellipsis-${currentPage}-${index}`}
                          className="page-item disabled"
                        >
                          <span className="page-link rounded-3">...</span>
                        </li>
                      );
                    }

                    const pageNumber = Number(item);
                    const isActive = currentPage === pageNumber;

                    return (
                      <li key={pageNumber} className="page-item">
                        <button
                          type="button"
                          onClick={() => handlePageChange(pageNumber)}
                          className={`page-link d-flex align-items-center justify-content-center rounded-3 fw-semibold shadow-none ${
                            isActive
                              ? "custom-page-active text-primary"
                              : "text-secondary"
                          }`}
                        >
                          {pageNumber}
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
    </section>
  );
}
