"use client";

import { useState, ReactNode } from "react";
import { documentToReactComponents } from "@contentful/rich-text-react-renderer";
import { INLINES, Document, BLOCKS } from "@contentful/rich-text-types";
import Image from "next/image";
import { getSafeImageSrc } from "@/utils/commonHelper";
import { SIZE, UITexts } from "@/utils/constants";
import "@/styles/AccordiansAndCards.css";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faPlus, faMinus } from "@fortawesome/free-solid-svg-icons";
import type {
  AccordiansAndCardsLayoutProps,
  Card,
  Accordion,
  PdfAction,
  Icon,
  Section,
  Action,
} from "@/types/accordiansAndCardsLayout.types";
import type { Options } from "@contentful/rich-text-react-renderer";
import Link from "next/link";
import { getPdfUrl } from "@/utils/getPdfUrl";

const richTextOptions: Options = {
  renderNode: {
    [BLOCKS.HEADING_2]: (node, children) => (
      <p className="customh2 text-primary fw-semibold accordions-rich-h2-gap">{children}</p>
    ),
    [INLINES.EMBEDDED_ENTRY]: (node) => {
      const iconUrl = node.data.target?.fields?.icon?.fields?.file?.url;
      if (!iconUrl) return null;
      return (
        <span className="me-2">
          <Image
            src={getSafeImageSrc(iconUrl)}
            alt={UITexts.image}
            width={SIZE.twentyFour}
            height={SIZE.twentyFour}
          />
        </span>
      );
    },
  },
};

export default function AccordiansAndCardsLayout({
  data,
}: Readonly<AccordiansAndCardsLayoutProps>): ReactNode {
  const [openItems, setOpenItems] = useState<Set<number>>(new Set());

  const [expandAll, setExpandAll] = useState<boolean>(false);

  // Common fields
  const title: string | undefined = data?.title;
  const subTitle = data?.subTitle;
  const description: string | Document | undefined = data?.description;
  const primaryContent: Document | undefined = data?.primaryContent;
  const secondaryContent: Document | undefined = data?.secondaryContent;
  const cards: Card[] = data?.cards || [];

  const accordions: Accordion[] = data?.accordians || [];
  const actions: Action[] = data?.actions || [];
  const pdfActionsField: PdfAction[] = data?.pdfActions || [];
  const icons: Icon[] = data?.icons || [];
  const sections: Section[] = data?.sections || [];
  const hasAccordions: boolean = accordions.length > 0;
  const toggleButtons: Action[] = hasAccordions ? actions : [];

  const fallbackPdfActions: PdfAction[] =
    pdfActionsField.length > 0
      ? pdfActionsField
      : (actions as unknown as PdfAction[]);

  const sectionPdfActions: PdfAction[] = hasAccordions
    ? pdfActionsField
    : fallbackPdfActions;

  const renderRichText = (value: string | Document | undefined): ReactNode => {
    if (!value) return null;
    if (typeof value === "string") return value;
    return documentToReactComponents(value, richTextOptions);
  };

  // Expand/Collapse labels (Nevada only)
  const expandLabel: string | undefined = toggleButtons.find((a: Action) =>
    a.fields.slug?.includes("expand"),
  )?.fields?.title;

  const collapseLabel: string | undefined = toggleButtons.find((a: Action) =>
    a.fields.slug?.includes("collapse"),
  )?.fields?.title;

  const hasExpandableAccordions = accordions.some((acc: Accordion) =>
    Boolean(acc.fields?.description),
  );

  const toggleAll = (): void => {
    if (!hasExpandableAccordions) return;
    setExpandAll((prev) => !prev);
    setOpenItems(new Set());
  };

  // Reusable PDF row for BOTH Nevada + California
  const renderPdfRow = (item: PdfAction | Action): ReactNode => {
    if (!item?.fields) return null;

    const f = item?.fields as PdfAction["fields"];
    const url: string = f.link?.[0]?.fields?.url ?? "";
    const uniquekey = f.slug;

    const fileName = f.link?.[0]?.fields?.files?.fields?.file?.fileName;
    const pdfIcon: Icon | undefined = icons.find((i: Icon) =>
      i?.fields?.slug?.includes("pdf"),
    );
    const linkIcon: Icon | undefined = icons.find((i: Icon) =>
      i?.fields?.slug?.includes("link"),
    );

    const pdfIconUrl: string | null =
      pdfIcon?.fields?.icon?.fields?.file?.url ?? null;

    const linkIconUrl: string | null =
      linkIcon?.fields?.icon?.fields?.file?.url ?? null;

    return (
      <Link
        href={fileName ? getPdfUrl(fileName) : url}
        target="_blank"
        key={uniquekey}
        rel={UITexts.noopenerNoreferrer}
        className="d-flex align-items-center "
      >
        {/* left PDF icon */}
        {pdfIconUrl && (
          <Image
            src={getSafeImageSrc(pdfIconUrl)}
            width={SIZE.thirtySix}
            height={SIZE.thirtySix}
            alt={UITexts.pdfIcon}
            className="icon-size"
          />
        )}

        {/* link text */}
        <p className="card-link-text desktop-ellipsis tabs-title mb-0">
          {f.title}
        </p>

        {/* right link icon */}
        {linkIconUrl && (
          <Image
            src={getSafeImageSrc(linkIconUrl)}
            width={SIZE.twentyTwo}
            height={SIZE.twentyTwo}
            alt={UITexts.externalIconAlt}
            className="ms-1"
          />
        )}
      </Link>
    );
  };

  return (
    <div className="container-xxl accordians-and-cards-section" >
      <div className="px-md-3 px-1 bottom-styles mt-0">
        {/* EXPAND/COLLAPSE (Nevada) */}
        {hasAccordions && toggleButtons.length > 0 ? (
          <div className="d-flex justify-content-between align-items-center mb-3 text-primary">
            {title && <p className="customh3 mb-0">{title}</p>}
          </div>
        ) : (
          // California
          title && (
            <h2 className="text-primary acc-and-cards-title first-layout-title">
              {title}
            </h2>
          )
        )}
        <div>
          {subTitle && (
            <div className="text-body mt-0 card-gap">
              {renderRichText(subTitle)}
            </div>
          )}

          {description && (
            <div className="text-body description download-app-space mt-0">
              {renderRichText(description)}
            </div>
          )}

          {/* California pdf section */}
          {sectionPdfActions.length > 0 && (
            <div className="pdf-section border rounded-3 accordians-and-cards-layout">
              {sectionPdfActions.map((item: PdfAction) => renderPdfRow(item))}
            </div>
          )}
        </div>

        {/* Cards Section */}
        {cards.length > 0 && (
          <div>
            {cards.map((card: Card) => {
              const icon = card?.fields?.icons?.[0]?.fields?.icon?.fields;
              return (
                <div
                  key={card.sys.id}
                  className="bg-secondary p-4 rounded-4 card-mb"
                >
                  {card?.fields?.title && (
                    <p className="customh4 text-primary fw-semibold mb-2 card-section-title">
                      {card?.fields?.title}
                    </p>
                  )}
                  {card?.fields?.subTitle && (
                    <div className="fs-5 mb-2 text-body ">
                      {documentToReactComponents(card?.fields?.subTitle)}
                    </div>
                  )}

                  {Array.isArray(card?.fields?.bulletPoints) &&
                    card.fields.bulletPoints.map((point: string) => (
                      <div
                        key={`${card.sys.id}-${point}`}
                        className="d-flex align-items-start gap-2 mb-1 text-body fs-normal"
                      >
                        {icon && (
                          <Image
                            className="flex-shrink-0 acc-check-icon"
                            src={getSafeImageSrc(icon?.file?.url)}
                            alt={UITexts.icon}
                            width={SIZE.twentyFour}
                            height={SIZE.twentyFour}
                            aria-hidden="true"
                          />
                        )}
                        <div className="d-flex justify-content-center align-items-center">
                          <p className="my-0 bullet-text fs-normal">{point}</p>
                        </div>
                      </div>
                    ))}

                  {card?.fields?.content && (
                    <div className="mt-2 text-body fs-normal">
                      {documentToReactComponents(card?.fields?.content)}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {primaryContent && (
          <div className="ms-0 description">
            {renderRichText(primaryContent)}
          </div>
        )}

        {hasAccordions && (
          <div className="d-flex justify-content-between align-items-center mb-3 section-title-row">
            {title && <h2 className="section-title mb-0">{title}</h2>}

            {toggleButtons.length > 0 && (
              <button
                type="button"
                onClick={toggleAll}
                className="btn btn-link p-0 fw-semibold text-primary text-decoration-underline fs-18"
              >
                {expandAll ? collapseLabel : expandLabel}
              </button>
            )}
          </div>
        )}

        {/* Nevada Accordions */}
        {hasAccordions && (
          <div className="mt-2">
            {accordions.map((acc: Accordion, idx: number) => {
              const f = acc.fields;
              const hasContent = Boolean(f.description);
              const isOpen: boolean =
                hasContent && (expandAll || openItems.has(idx));

              return (
                <div
                  key={acc.sys.id}
                  className={` border rounded-3 overflow-hidden accordion-wrapper ${
                    isOpen ? "is-open" : ""
                  }`}
                >
                  {/* Header */}
                  <button
                    type="button"
                    onClick={() => {
                      if (!hasContent || expandAll) return;

                      setOpenItems((prev) => {
                        const next = new Set(prev);
                        if (next.has(idx)) {
                          next.delete(idx);
                        } else {
                          next.add(idx);
                        }
                        return next;
                      });
                    }}
                    className="d-flex justify-content-between align-items-center p-3 accordion-header w-100 bg-transparent border-0 text-start"
                    aria-expanded={hasContent ? isOpen : undefined}
                    disabled={!hasContent}
                  >
                    <p className="customh6 mb-0 accordion-title">{f.title}</p>

                    {hasContent && (
                      <FontAwesomeIcon
                        icon={isOpen ? faMinus : faPlus}
                        className="accordion-plus-minus"
                        aria-hidden="true"
                      />
                    )}
                  </button>

                  {/* Body */}
                  {isOpen && (
                    <div className="accordion-body">
                      <div className=" mb-3 description">
                        {documentToReactComponents(f.description)}
                      </div>

                      {f.actions &&
                        f.actions.length > 0 &&
                        f.actions.map((a: PdfAction) => renderPdfRow(a))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* Secondary content */}
        {secondaryContent && (
          <div className=" contact-title">
            {documentToReactComponents(secondaryContent, richTextOptions)}
          </div>
        )}

        {/* ADDRESS SECTION (Postal / Fax / Email) */}
        {sections &&
          sections.length > 0 &&
          sections.map((section: Section) => {
            const sectionCards = section?.fields?.cards || [];

            return (
              <div key={section.sys.id} className="mt-3 ">
                <div className="row gx-0 accordions-cards-row">
                  {sectionCards.map((card) => {
                    const f = card.fields;

                    const iconAsset: string | null = f?.icons?.[0]?.fields?.icon
                      ?.fields?.file?.url
                      ? getSafeImageSrc(
                          f?.icons?.[0]?.fields?.icon?.fields?.file?.url,
                        )
                      : null;

                    return (
                      <div
                        key={card.sys.id}
                        className="col-12 col-lg-4 mb-4 px-0"
                      >
                        <div>
                          {/* Title + Icon */}
                          {f?.title && (
                            <div className="d-flex align-items-start gap-3 ">
                              {iconAsset && (
                                <Image
                                  src={iconAsset}
                                  alt={UITexts.image}
                                  width={SIZE.thirtySix}
                                  height={SIZE.thirtySix}
                                  aria-hidden="true"
                                />
                              )}
                              <p className="customh3 fw-semibold mb-2 text-primary">
                                {f.title}
                              </p>
                            </div>
                          )}

                          {/* Content */}
                          {f?.content && (
                            <div className=" content-data">
                              {documentToReactComponents(f.content)}
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
      </div>
    </div>
  );
}
