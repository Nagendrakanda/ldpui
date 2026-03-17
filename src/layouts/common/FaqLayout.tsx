"use client";

import React, { useState, useEffect } from "react";

import {
  documentToReactComponents,
  Options,
} from "@contentful/rich-text-react-renderer";

import { BLOCKS, INLINES } from "@contentful/rich-text-types";

import { useRouter } from "next/navigation";

import type {
  SectionData,
  FaqItem,
  FaqActionEntry,
} from "@/types/faqLayout.types";

import {
  getLinkTargetProps,
  getSafeImageSrc,
  isExternalLink,
  isInternalUrl,
} from "@/utils/commonHelper";

import Link from "next/link";

import Image from "next/image";

import { SIZE, UITexts } from "@/utils/constants";

import { useIsMobile } from "@/utils/useIsMobile";

import "@/styles/FaqLayout.css";

export function createRichTextOptions(
  router: ReturnType<typeof useRouter>,

  isClient: boolean,

  onBeforeNavigate?: () => void,
  actions?: FaqActionEntry[],
): Options {
  let embeddedAssetIndex = 0;

  const resolveActionTarget = (
    action?: FaqActionEntry,
  ): { href: string; isInternal: boolean } | null => {
    const fields = action?.fields;
    if (!fields) return null;

    const linkUrl = fields.link?.[0]?.fields?.url;
    const url = linkUrl || fields.url || fields.slug;
    if (!url) return null;

    return {
      href: getSafeImageSrc(url),
      isInternal:
        fields.link?.[0]?.fields?.isInternal ??
        fields.isInternal ??
        isInternalUrl(url),
    };
  };

  const renderEmbeddedAssetWithAction = (node: {
    data?: {
      target?: {
        fields?: {
          title?: string;
          file?: {
            url?: string;
            details?: { image?: { width?: number; height?: number } };
          };
        };
      };
    };
  }) => {
    const assetFields = node?.data?.target?.fields;
    const imageUrl = getSafeImageSrc(assetFields?.file?.url);
    if (!imageUrl) return null;

    const action = resolveActionTarget(actions?.[embeddedAssetIndex]);
    embeddedAssetIndex += 1;

    const altText = assetFields?.title ?? UITexts.image;
    const imageWidth = assetFields?.file?.details?.image?.width ?? 200;
    const imageHeight = assetFields?.file?.details?.image?.height ?? 60;

    const image = (
      <Image
        src={imageUrl}
        alt={altText}
        width={imageWidth}
        height={imageHeight}
        className="faq-inline-asset"
      />
    );

    if (!action) {
      return <span className="faq-inline-asset-wrap">{image}</span>;
    }

    return (
      <Link
        href={action.href}
        {...getLinkTargetProps(action.isInternal)}
        className="faq-inline-asset-link"
      >
        {image}
      </Link>
    );
  };

  return {
    renderNode: {
      [INLINES.HYPERLINK]: (node, children) => {
        const url = node.data.uri;

        const external = isExternalLink(url);

        if (!isClient) {
          return (
            <Link
              href={url}
              {...getLinkTargetProps(!external)}
              className="question-title link-element"
            >
              {children}
            </Link>
          );
        }

        const isInternal =
          url.startsWith("/") || url.includes(globalThis.location.origin);

        if (isInternal) {
          return (
            <Link
              href={url}
              className="question-title link-element"
              onClick={onBeforeNavigate}
            >
              {children}
            </Link>
          );
        }

        return (
          <Link
            href={url}
            target="_blank"
            rel={UITexts.noopenerNoreferrer}
            className="question-title link-element"
          >
            {children}
          </Link>
        );
      },

      [UITexts.embeddedEntryInline]: (node) => {
        const fields = node?.data?.target?.fields;

        if (!fields) return null;

        const icon = getSafeImageSrc(
          fields?.icon?.fields?.file?.url ??
            fields?.icons?.[0]?.fields?.file?.url,
        );

        return (
          <span className="embedded-inline">
            {icon && (
              <Image
                src={icon}
                alt={fields?.title ?? UITexts.image}
                width={SIZE.twentyFour}
                height={SIZE.twentyFour}
                className="img-fluid me-2"
              />
            )}

            <span className="embedded-text">{fields?.title}</span>
          </span>
        );
      },

      [INLINES.ASSET_HYPERLINK]: (node) => renderEmbeddedAssetWithAction(node),

      [BLOCKS.EMBEDDED_ASSET]: (node) => renderEmbeddedAssetWithAction(node),

      [BLOCKS.HEADING_1]: (_, children) => (
        <h1 className="text-primary">{children}</h1>
      ),

      [BLOCKS.HEADING_2]: (_, children) => (
        <h2 className="text-primary">{children}</h2>
      ),

      [BLOCKS.HEADING_3]: (_, children) => (
        <p className="customh3 text-primary">{children}</p>
      ),

      [BLOCKS.HEADING_4]: (_, children) => (
        <p className="customh4 text-primary">{children}</p>
      ),

      [BLOCKS.HEADING_5]: (_, children) => (
        <p className="customh5 text-primary">{children}</p>
      ),

      [BLOCKS.HEADING_6]: (_, children) => (
        <p className="customh6 text-primary">{children}</p>
      ),
    },
  };
}

const FaqLayout: React.FC<{ data: SectionData }> = ({ data }) => {
  const router = useRouter();

  const [isClient] = useState<boolean>(() => typeof globalThis !== "undefined");

  const [expandedIds, setExpandedIds] = useState<string[]>([]);

  const isMobile = useIsMobile();

  // Save expanded state + scroll position before navigating to an internal link

  const handleBeforeNavigate = () => {
    sessionStorage.setItem("faq-expanded-ids", JSON.stringify(expandedIds));

    sessionStorage.setItem("faq-scroll-y", String(window.scrollY));
  };

  const options = createRichTextOptions(router, isClient, handleBeforeNavigate);

  const faqs: FaqItem[] =
    data?.accordians?.map((faq, index) => ({
      id: `${faq?.fields?.slug}-${index}`,

      question: faq?.fields?.title,

      answer: faq?.fields?.description,

      cardContent: faq?.fields?.cardContent || [],

      actions: faq?.fields?.actions || [],
    })) ?? [];

  const allExpanded = expandedIds.length === faqs.length;

  useEffect(() => {
    // Restore expanded state saved before internal navigation

    const savedState = sessionStorage.getItem("faq-expanded-ids");

    const savedScrollY = sessionStorage.getItem("faq-scroll-y");

    if (savedState) {
      const parsed: string[] = JSON.parse(savedState);

      setExpandedIds(parsed);

      sessionStorage.removeItem("faq-expanded-ids");

      if (savedScrollY) {
        setTimeout(() => {
          window.scrollTo({
            top: parseInt(savedScrollY, 10),
            behavior: "instant",
          });

          sessionStorage.removeItem("faq-scroll-y");
        }, 50);
      }

      return;
    }

    const hash = globalThis.location.hash.replace("#", "");

    if (hash) {
      setExpandedIds([hash]);

      setTimeout(() => {
        const el = document.getElementById(`panel-${hash}`);

        if (el) {
          el.scrollIntoView({ behavior: "smooth", block: "center" });
        } else {
          const btn = document.getElementById(
            `${UITexts.controlLabel}-${hash}`,
          );

          btn?.scrollIntoView({ behavior: "smooth", block: "start" });
        }

        history.replaceState(null, "", globalThis.location.pathname);
      }, 100);
    }
  }, []);

  // to toggle accordion

  const toggleAccordion = (id: string) => {
    const isCurrentlyOpen = expandedIds.includes(id);

    setExpandedIds((prev) =>
      isCurrentlyOpen ? prev.filter((x) => x !== id) : [...prev, id],
    );

    if (isCurrentlyOpen) {
      history.replaceState(null, "", globalThis.location.pathname);
    } else {
      history.replaceState(null, "", `#${id}`);
    }
  };

  const toggleAll = () => {
    setExpandedIds(allExpanded ? [] : faqs.map((f) => f.id));
  };

  const plusIconSrc = getSafeImageSrc(
    data?.icons?.[0]?.fields?.icon?.fields?.file?.url,
  );

  const minusIconSrc = getSafeImageSrc(
    data?.icons?.[1]?.fields?.icon?.fields?.file?.url,
  );

  return (
    <section className="container-xxl faq">
      <div className="px-md-3">
        {/* HEADER */}

        <div>
          <h1 className="page-heading text-primary fw-semibold mb-0">
            {data?.title}
          </h1>
        </div>

        <div className="text-end mb-2">
          <button
            type="button"
            onClick={toggleAll}
            className="btn btn-link p-0  text-primary text-decoration button-text faq-expand-style fw-semibold"
            aria-expanded={allExpanded}
          >
            {allExpanded ? UITexts.collapse : UITexts.expand}
          </button>
        </div>

        {/* ACCORDION */}

        <div>
          {faqs.map((faq) => {
            const isOpen = expandedIds.includes(faq.id);

            return (
              <div
                key={faq.id}
                className={`faq-box w-100 text-start ${isOpen ? "bg-faq-open" : ""}`}
              >
                {/* QUESTION */}

                <button
                  onClick={() => toggleAccordion(faq.id)}
                  aria-expanded={isOpen}
                  aria-controls={`${UITexts.panel}-${faq.id}`}
                  id={`${UITexts.controlLabel}-${faq.id}`}
                  className="btn w-100 text-start d-flex justify-content-between align-items-center border-0 p-3 gap-1"
                >
                  <span className="question-title fw-semibold min-text">
                    {faq.question}
                  </span>

                  <span className="plus" aria-hidden="true">
                    {isOpen
                      ? minusIconSrc && (
                          <Image
                            src={minusIconSrc}
                            alt={UITexts.collapse}
                            width={isMobile ? SIZE.twenty : SIZE.twentyFour}
                            height={isMobile ? SIZE.twenty : SIZE.twentyFour}
                            className="faq-toggle-icon"
                          />
                        )
                      : plusIconSrc && (
                          <Image
                            src={plusIconSrc}
                            alt={UITexts.expand}
                            width={isMobile ? SIZE.twenty : SIZE.twentyFour}
                            height={isMobile ? SIZE.twenty : SIZE.twentyFour}
                            className="faq-toggle-icon"
                          />
                        )}
                  </span>
                </button>

                {/* ANSWER */}

                {isOpen && (
                  <div
                    className="text-body faq-answer mb-0 min-text px-3"
                    id={`${UITexts.panel}-${faq.id}`}
                    aria-labelledby={`${UITexts.controlLabel}-${faq.id}`}
                  >
                    {/* CARD CONTENT */}

                    {faq?.cardContent && faq?.cardContent?.length > 0 ? (
                      <div className="row g-3">
                        {faq?.cardContent.map((card, idx) => {
                          const iconUrl =
                            card?.fields?.icons?.[0]?.fields?.icon?.fields?.file
                              ?.url;

                          const icon = getSafeImageSrc(iconUrl);

                          return (
                            <div key={`${faq?.id}-card-${idx}`}>
                              <div className="d-flex gap-3">
                                {/* LEFT ICON */}

                                {icon && (
                                  <Image
                                    src={icon}
                                    alt={card?.fields?.title ?? UITexts.image}
                                    width={SIZE.thirtySix}
                                    height={SIZE.thirtySix}
                                  />
                                )}

                                {/* RIGHT CONTENT */}

                                <div className="card-text-container">
                                  <p className="customh6 text-primary fw-semibold fs-4">
                                    {card?.fields?.title}
                                  </p>

                                  <div className="text-body rich-text-wrapper">
                                    {documentToReactComponents(
                                      card?.fields?.subTitle,

                                      options,
                                    )}
                                  </div>
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    ) : (
                      /* FALLBACK NORMAL FAQ ANSWER */

                      faq?.answer &&
                      documentToReactComponents(
                        faq?.answer,
                        createRichTextOptions(
                          router,
                          isClient,
                          handleBeforeNavigate,
                          faq?.actions,
                        ),
                      )
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {data?.primaryContent && (
          <div className="text-body min-text mt-5">
            {documentToReactComponents(data?.primaryContent, options)}
          </div>
        )}
      </div>
    </section>
  );
};

export default FaqLayout;
