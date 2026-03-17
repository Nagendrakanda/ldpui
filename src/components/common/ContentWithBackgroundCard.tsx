import React from "react";
import Image from "next/image";
import {
  CardsListProps,
  ContentfulCard,
} from "@/types/dynamicCardsWithImage.types";
import { getIconSize, getSafeImageSrc } from "@/utils/commonHelper";
import { SIZE } from "@/utils/constants";

const CardsList = ({
  cards,
  isMobile,
  image,
  dynamicStyles,
}: CardsListProps) => {
  return (
    <>
      {cards.map((card: ContentfulCard, index: number) => {
        const cardTitle = card?.fields?.title || "";
        const iconUrl =
          card?.fields?.icons?.[0]?.fields?.icon?.fields?.file?.url || "";
        const iconTheme =
          card?.fields?.icons?.[0]?.fields?.theme?.fields?.dynamicStyles || {};

        const { width: iconWidth, height: iconHeight } = getIconSize(
          iconTheme,
          isMobile,
        );

        if (iconUrl) {
          return (
            <div
              key={`${cardTitle}-${index}`}
              className={`d-flex ${
                image && !isMobile
                  ? "col-12 mb-2 mb-md-0"
                  : "align-items-center mt-0 mb-2 mb-md-0"
              }`}
            >
              <div className="d-flex align-items-center mb-2">
                {/* icon circle */}
                <div
                  className="benefit-icon"
                  style={
                    {
                      "--icon-width": iconWidth,
                      "--icon-height": iconHeight,
                    } as React.CSSProperties
                  }
                >
                  <Image
                    className="section-image"
                    src={getSafeImageSrc(iconUrl)}
                    alt={cardTitle}
                    width={SIZE.fifty}
                    height={SIZE.fifty}
                    aria-hidden="true"
                  />
                </div>

                <p
                  className={`section-content ms-2 ${image && !isMobile ? "" : "me-3 "} ${
                    dynamicStyles?.contentColor === "white"
                      ? "text-white"
                      : "text-body"
                  } text-wrap text-start`}
                >
                  {cardTitle}
                </p>
              </div>
            </div>
          );
        }

        return (
          <div key={`${cardTitle}-${index}`} className="benefit-text text-start">
            <p
              className={`section-content py-2 ${
                dynamicStyles?.contentColor === "white"
                  ? "text-white"
                  : "text-body"
              } text-wrap`}
            >
              {cardTitle}
            </p>
          </div>
        );
      })}
    </>
  );
};

export default CardsList;
