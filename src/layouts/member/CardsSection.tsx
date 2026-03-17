"use client";

import React from "react";
import Image from "next/image";
import Link from "next/link";
import {
  OralHealthCard,
  CardsSectionProps,
} from "@/types/cardsWithIconsSection.types";
import {
  getLinkTargetProps,
  getSafeImageSrc,
  isExternalLink,
} from "@/utils/commonHelper";
import { UITexts } from "@/utils/constants";

const normalizeHref = (href?: string): string => {
  if (!href) return "#";
  if (href.startsWith("/")) return href;
  if (href.startsWith("http://") || href.startsWith("https://")) return href;
  return href;
};

const resolveCardLink = (card: OralHealthCard) => {
  const cardFields = card?.fields as
    | {
        slug?: string;
        parentRoute?: string;
      }
    | undefined;

  const action = card?.fields?.actions?.[0]?.fields as
    | {
        url?: string;
        slug?: string;
        isInternal?: boolean;
        link?:
          | string
          | Array<{
              fields?: {
                url?: string;
                isInternal?: boolean;
              };
            }>;
      }
    | undefined;

  const firstLinkedEntry =
    Array.isArray(action?.link) && action.link.length > 0
      ? action.link[0]
      : undefined;
  const linkedUrl = firstLinkedEntry?.fields?.url;
  const directUrl = action?.url;
  const slugUrl = action?.slug;
  const cardRouteFallback =
    cardFields?.parentRoute && cardFields?.slug
      ? `${cardFields.parentRoute.replace(/\/+$/, "")}/${cardFields.slug.replace(/^\/+/, "")}`
      : undefined;
  const resolvedUrl = directUrl ?? slugUrl ?? cardRouteFallback ?? linkedUrl;
  const href = normalizeHref(resolvedUrl);

  const explicitInternal =
    firstLinkedEntry?.fields?.isInternal ?? action?.isInternal;
  const isInternal = explicitInternal ?? !isExternalLink(href);

  return { href, isInternal };
};

const CardsSection = ({ data }: CardsSectionProps) => {
  if (!data) return null;

  const backgroundColor =
    data?.sectionBackgroundColor?.match(/#[0-9a-fA-F]{3,8}/)?.[0] ?? "white";

  return (
    <section style={{ backgroundColor }}>
      <div className="container-xxl">
        <div className="px-md-3 mx-1">
          {data.title && (
            <h2 className="image-card-subtitle text-primary text-h2 pt-5">
              {data.title}
            </h2>
          )}
          <div className="row g-4 pb-5">
            {data?.cards?.map((card: OralHealthCard) => {
              const c = card.fields;
              const imageUrl = c?.image?.[0]?.fields?.file?.url
                ? getSafeImageSrc(c?.image?.[0]?.fields?.file?.url)
                : null;
              const { href, isInternal } = resolveCardLink(card);

              return (
                <div
                  key={card.sys.id}
                  className="col-12 col-md-6 col-lg-4 d-flex"
                >
                  <Link
                    href={href}
                    {...getLinkTargetProps(isInternal)}
                    className="w-100"
                  >
                    {/* CARD */}
                    <div className="bg-white link-element rounded-4 shadow-sm overflow-hidden h-100 d-flex flex-column card-with-icon card-border-style">
                      {imageUrl && (
                        <div className="ratio ratio-16x9">
                          <Image
                            src={imageUrl}
                            alt={c?.title || UITexts.image}
                            fill
                            className="object-fit-cover"
                          />
                        </div>
                      )}

                      <div className="p-3 d-flex flex-column flex-grow-1">
                        <p className="fw-semibold text-primary mb-3 icon-card-title">
                          {c?.title}
                        </p>
                      </div>
                    </div>
                  </Link>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
};

export default CardsSection;
