"use client";

import Link from "next/link";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faChevronRight } from "@fortawesome/free-solid-svg-icons";
import { getLinkTargetProps, isExternalLink } from "@/utils/commonHelper";
import "@/styles/ImportantNoticesSection.css";

type ContentfulLinkFields = {
  title?: string;
  url?: string;
  isInternal?: boolean;
};

type ContentfulActionFields = {
  title?: string;
  url?: string;
  slug?: string;
  isInternal?: boolean;
  link?: Array<{ fields?: ContentfulLinkFields }>;
};

type ImportantNoticesData = {
  title?: string;
  links?: Array<{ fields?: ContentfulLinkFields }>;
  actions?: Array<{ fields?: ContentfulActionFields }>;
  cards?: Array<{
    fields?: { actions?: Array<{ fields?: ContentfulActionFields }> };
  }>;
};

type ImportantNoticesProps = {
  data?: ImportantNoticesData;
};

const normalizeHref = (href?: string): string => {
  if (!href) return "#";
  if (href.startsWith("/")) return href;
  if (href.startsWith("http://") || href.startsWith("https://")) return href;
  return `/${href}`;
};

const getPrimaryLink = (data?: ImportantNoticesData) => {
  const firstLink = data?.links?.[0]?.fields;
  if (firstLink?.url) {
    const href = firstLink.url;
    return {
      label: firstLink.title ?? href,
      href: normalizeHref(href),
      isInternal: firstLink.isInternal ?? !isExternalLink(href),
    };
  }

  const actionCandidates = [
    data?.actions?.[0]?.fields,
    data?.cards?.[0]?.fields?.actions?.[0]?.fields,
  ];

  for (const action of actionCandidates) {
    if (!action) continue;
    const nestedLink = action.link?.[0]?.fields;
    const resolvedHref = nestedLink?.url ?? action.url ?? action.slug;
    if (!resolvedHref) continue;

    return {
      label: action.title ?? nestedLink?.title ?? resolvedHref,
      href: normalizeHref(resolvedHref),
      isInternal:
        nestedLink?.isInternal ??
        action.isInternal ??
        !isExternalLink(resolvedHref),
    };
  }

  return null;
};

export default function ImportantNoticesSection({
  data,
}: Readonly<ImportantNoticesProps>) {
  if (!data) return null;

  const primaryLink = getPrimaryLink(data);
  if (!data.title && !primaryLink) return null;

  return (
    <section className="container-xxl">
      <div className="px-md-3 px-1">
        <div className="important-notice-banner">
          {data.title && (
            <p className="customh3 important-notice-title ">{data.title}</p>
          )}

          {primaryLink && (
            <Link
              href={primaryLink.href}
              {...getLinkTargetProps(primaryLink.isInternal)}
              className="important-notice-link text-primary"
            >
              <span>{primaryLink.label}</span>
              <span aria-hidden="true" className="important-notice-arrow">
                <FontAwesomeIcon icon={faChevronRight} size="sm" />
              </span>
            </Link>
          )}
        </div>
      </div>
    </section>
  );
}
