import React from "react";
import Link from "next/link";
import {
  LinkItem,
  Card,
  SitemapLayoutProps,
} from "@/types/sitemapLayout.types";
import "@/styles/SitemapLayout.css";
import { UITexts } from "@/utils/constants";

const renderLink = (linkItem: LinkItem, level: number = 0) => {
  const title = linkItem?.fields?.title;
  const url = linkItem?.fields?.url;
  const isInternal = linkItem?.fields?.isInternal;
  const link = linkItem?.fields?.link;
  const hasChildren = link && link.length > 0;

  if (!title) return null;

  let linkElement = (
    <span className="text-primary fw-semibold text-decoration-underline sitemap-link-text min-text">
      {title}
    </span>
  );

  if (url) {
    if (isInternal) {
      linkElement = (
        <Link
          href={url}
          className="text-primary text-decoration-underline sitemap-link-text min-text"
        >
          {title}
        </Link>
      );
    } else {
      linkElement = (
        <a
          href={url}
          className="text-primary text-decoration-underline sitemap-link-text min-text"
          target="_blank"
          rel={UITexts.noopenerNoreferrer}
        >
          {title}
        </a>
      );
    }
  }

  return (
    <div key={linkItem?.fields?.slug} className="mb-1">
      {linkElement}
      {hasChildren && (
        <div className="ms-4 mt-3">
          {link?.map((childLink) => renderLink(childLink, level + 1))}
        </div>
      )}
    </div>
  );
};

const SitemapLayout: React.FC<SitemapLayoutProps> = ({ data }) => {
  const cards = data?.cards || [];

  const column1Cards = cards.slice(0, 2);
  const column2Cards = cards.slice(2, 4);
  const column3Cards = cards.slice(4);

  const renderCard = (card: Card) => {
    const firstAction = card?.fields?.actions?.[0];
    const hasTitleLink = firstAction?.fields?.url;
    const actionsToDisplay = hasTitleLink
      ? card?.fields?.actions?.slice(1)
      : card?.fields?.actions;

    return (
      <div key={card?.fields?.slug} className="mb-1">
        {hasTitleLink ? (
          <div className="d-block mb-0">
            <Link
              href={firstAction?.fields?.url || "#"}
              className="text-primary fw-bold text-decoration-underline sitemap-title"
            >
              {card?.fields?.title}
            </Link>
          </div>
        ) : (
          <h2 className="text-primary fw-bold text-decoration-underline sitemap-title mb-3 min-text">
            {card?.fields?.title}
          </h2>
        )}
        <div className="d-flex flex-column gap-2">
          {actionsToDisplay?.map((action) => renderLink(action))}
        </div>
      </div>
    );
  };

  return (
    <div className="container-xxl">
      <div className=" pb-5 pt-3 px-1 px-md-3">
        <div className="row g-4">
          <div className="col-12 col-md-6 col-lg-4">
            {column1Cards?.map((card) => renderCard(card))}
          </div>

          <div className="col-12 col-md-6 col-lg-4">
            {column2Cards?.map((card) => renderCard(card))}
          </div>

          <div className="col-12 col-md-6 col-lg-4">
            {column3Cards?.map((card) => renderCard(card))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default SitemapLayout;
