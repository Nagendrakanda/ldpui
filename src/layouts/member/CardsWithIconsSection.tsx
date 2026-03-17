import React from "react";
import Link from "next/link";
import Image from "next/image";
import {
  documentToReactComponents,
  Options,
} from "@contentful/rich-text-react-renderer";
import { INLINES } from "@contentful/rich-text-types";

import {
  CardsWithIconsSectionProps,
  CardCategory,
} from "@/types/cardsWithIconsSection.types";
import { SIZE, UITexts } from "@/utils/constants";
import "@/styles/DynamicForm.css";
import {
  getLinkTargetProps,
  getSafeImageSrc,
  isExternalLink,
} from "@/utils/commonHelper";

const normalizeHref = (href?: string): string => {
  if (!href) return "#";
  if (href.startsWith("/")) return href;
  if (href.startsWith("http://") || href.startsWith("https://")) return href;
  return href;
};

const resolveCardAction = (card: CardCategory) => {
  const cardFields = card?.fields as
    | {
        slug?: string;
        parentRoute?: string;
      }
    | undefined;

  const actionFields = card?.fields?.actions?.[0]?.fields as
    | {
        url?: string;
        slug?: string;
        isInternal?: boolean;
        link?: { fields?: { url?: string; isInternal?: boolean } }[];
      }
    | undefined;

  const linkedUrl = actionFields?.link?.[0]?.fields?.url;
  const directUrl = actionFields?.url;
  const slugUrl = actionFields?.slug;
  const cardRouteFallback =
    cardFields?.parentRoute && cardFields?.slug
      ? `${cardFields.parentRoute.replace(/\/+$/, "")}/${cardFields.slug.replace(/^\/+/, "")}`
      : undefined;
  const href = normalizeHref(
    directUrl ?? slugUrl ?? cardRouteFallback ?? linkedUrl,
  );
  const explicitInternal =
    actionFields?.isInternal ?? actionFields?.link?.[0]?.fields?.isInternal;
  const isInternal = explicitInternal ?? !isExternalLink(href);

  return { href, isInternal };
};

const richTextOptions: Options = {
  renderNode: {
    [INLINES.HYPERLINK]: (node, children) => {
      const url = node.data.uri;
      const external = isExternalLink(url);
      return (
        <Link
          href={url}
          {...getLinkTargetProps(!external)}
          className="text-primary link-element"
        >
          {children}
        </Link>
      );
    },
  },
};
const CardsWithIconsSection = ({ data }: CardsWithIconsSectionProps) => {
  if (!data) return null;

  const { cards } = data;
  const cardColumnClass =
    cards?.length === 2
      ? "col-12 col-sm-6 col-lg-6 col-xl-6 d-flex"
      : "col-12 col-sm-6 col-lg-4 col-xl-4 d-flex";
  return (
    <div className="container-xxl bottom-styles">
      <div className="row g-4 py-0 px-1 px-md-3 mt-md-0">
        {data.title && (
          <h2 className="text-primary text-h2 oral-description">
            {data.title}
          </h2>
        )}
        {(!cards || cards.length === 0) && (
          <p className="text-center text-muted">
            {UITexts.noCategoriesAvailable}
          </p>
        )}
        {cards?.map((card: CardCategory, index) => {
          const { href, isInternal } = resolveCardAction(card);
          const iconUrl =
            card?.fields.icons?.[0]?.fields?.icon?.fields?.file?.url &&
            getSafeImageSrc(
              card?.fields?.icons[0]?.fields?.icon?.fields?.file?.url,
            );

          return (
            <div key={`${card.sys.id}-${index}`} className={cardColumnClass}>
              {/* LINK WRAPPER */}
              <Link
                href={href}
                {...getLinkTargetProps(isInternal)}
                className="text-decoration-none text-dark w-100 d-flex"
                aria-label={`${UITexts.readMore} ${card?.fields?.title}`}
              >
                {/* CARD */}
                <div className="card border rounded-4 shadow-sm w-100 h-100 card-with-icon card-border-style">
                  <div className="card-body d-flex flex-column gap-2 p-4">
                    {/* ICON */}
                    {iconUrl && (
                      <div>
                        <Image
                          src={iconUrl}
                          alt=""
                          width={SIZE.fourtyFour}
                          height={SIZE.fourtyFour}
                          className="img-contain"
                        />
                      </div>
                    )}

                    {/* TITLE */}
                    <p className="fw-semibold text-primary mb-0 mt-3 external-modal-title">
                      {card?.fields?.title}
                    </p>
                    {card.fields.subTitle && <hr className="my-2 opacity-25" />}
                    {/* SUBTITLE */}
                    <div className="text-secondary text-body flex-grow-1 card-name-content">
                      {card.fields.subTitle &&
                        documentToReactComponents(card.fields.subTitle)}
                    </div>
                  </div>
                </div>
              </Link>
            </div>
          );
        })}

        {data.subTitle && (
          <div className="card-content-layout p-60">
            {data.subTitle &&
              documentToReactComponents(data.subTitle, richTextOptions)}
          </div>
        )}

        {data.description && (
          <div className="oral-description">
            <div className="card-content-layout">
              {data.description &&
                documentToReactComponents(data.description, richTextOptions)}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default CardsWithIconsSection;
