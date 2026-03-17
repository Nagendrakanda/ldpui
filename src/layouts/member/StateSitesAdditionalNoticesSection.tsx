"use client";
import { documentToReactComponents } from "@contentful/rich-text-react-renderer";
import type { Options } from "@contentful/rich-text-react-renderer";
import { INLINES, BLOCKS } from "@contentful/rich-text-types";
import Image from "next/image";
import Link from "next/link";
import {
  getLinkTargetProps,
  getSafeImageSrc,
  isExternalLink,
} from "@/utils/commonHelper";
import { getPdfUrl } from "@/utils/getPdfUrl";
import { SIZE, UITexts } from "@/utils/constants";
import "@/styles/NewsSectionLayout.css";
import type {
  ContentfulCard,
  StateSiteSectionProps,
} from "@/types/statePages.types";
import "@/styles/StateSiteAdditionalNoticesSection.css";

const richTextOptions: Options = {
  renderText: (text: string) => {
    // preserve line breaks
    const counts = new Map<string, number>();
    return text
      .split("\n")
      .reduce((children: React.ReactNode[], segment, index) => {
        const currentCount = counts.get(segment) ?? 0;
        counts.set(segment, currentCount + 1);
        const key = `${segment}-${currentCount}`;
        return [...children, index > 0 && <br key={`br-${key}`} />, segment];
      }, []);
  },
  renderNode: {
    // Standard hyperlinks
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

    // Inline asset hyperlinks (PDFs, docs, etc.)
    [INLINES.ASSET_HYPERLINK]: (node, children) => {
      const file = node.data.target?.fields?.file;
      const fileName = file?.fileName;
      const url = file?.url;
      let href = "";
      if (fileName) {
        href = getPdfUrl(fileName);
      } else if (url) {
        href = getSafeImageSrc(url);
      }
      return href ? (
        <Link
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          className="text-primary link-element"
        >
          {children}
        </Link>
      ) : null;
    },

    // Embedded assets (images inside rich text)
    [BLOCKS.EMBEDDED_ASSET]: (node) => {
      const file = node.data.target?.fields?.file;
      const title = node.data.target?.fields?.title || UITexts.image;
      if (!file?.url) return null;

      return (
        <Image
          src={getSafeImageSrc(file.url)}
          alt={title}
          width={SIZE.fourHundredFifty}
          height={SIZE.fourHundredFifty}
          className="embedded-asset img-fluid rounded-4 my-3"
        />
      );
    },
  },
};

const renderRich = (value?: Parameters<typeof documentToReactComponents>[0]) =>
  value ? documentToReactComponents(value, richTextOptions) : null;

const getPrimaryAction = (card?: ContentfulCard) =>
  card?.fields?.actions?.[0]?.fields;

const getFileNameFromUrl = (url?: string): string | undefined => {
  if (!url) return undefined;
  const pathname = getSafeImageSrc(url).split("?")[0].split("#")[0];
  const fileName = pathname.split("/").pop()?.trim();
  if (!fileName?.includes(".")) return undefined;
  return decodeURIComponent(fileName);
};

const resolveAction = (
  action?: ReturnType<typeof getPrimaryAction>,
): { href: string; isInternal: boolean } => {
  if (!action) return { href: "#", isInternal: true };

  const linkedUrl = action.link?.[0]?.fields?.url;
  const directUrl = (action as { url?: string })?.url;
  const resolvedUrl = linkedUrl ?? directUrl;
  if (resolvedUrl) {
    const fileName = getFileNameFromUrl(resolvedUrl);
    if (fileName) {
      return { href: getPdfUrl(fileName), isInternal: false };
    }
    const linkedIsInternal = action.link?.[0]?.fields?.isInternal;
    const isInternal =
      linkedIsInternal ?? action.isInternal ?? !isExternalLink(resolvedUrl);
    return { href: resolvedUrl, isInternal };
  }

  if (!action.slug) return { href: "#", isInternal: true };
  return {
    href: action.isInternal ? `/${action.slug}` : action.slug,
    isInternal: action.isInternal ?? !isExternalLink(action.slug),
  };
};

export default function StateSitesAdditionalNoticesSection({
  data,
}: Readonly<StateSiteSectionProps>) {
  if (!data) return null;

  const { title, description, cards } = data;

  return (
    <section className="container-xxl">
      <div className="px-md-3 px-1 notice-card-space">
        <div className="card mb-4 addtional-notice-card">
          {title && (
            <h2 className="text-primary fw-semibold text-h2 grievance-title">
              {title}
            </h2>
          )}
          {description && (
            <div className="text-body addtional-notice-data">
              {renderRich(description)}
            </div>
          )}
        </div>
        {cards && cards.length > 0 && (
          <div className="row g-3 ">
            {cards.map((card) => {
              const fields = card?.fields;
              const imageUrl = fields?.image?.[0]?.fields?.file?.url
                ? getSafeImageSrc(fields.image[0].fields.file.url)
                : "";
              const action = getPrimaryAction(card);
              const resolvedAction = resolveAction(action);

              return (
                <div
                  key={card?.sys?.id ?? fields?.title}
                  className="col-12 col-md-12"
                >
                  <div className="card h-100 shadow-sm border-1 rounded-4 accordion-body">
                    <div className="d-flex flex-column flex-md-row align-items-center align-items-md-center justify-content-between logo-card gap-3">
                      {/* logo */}
                      {imageUrl && (
                        <div className="flex-shrink-0 mb-3 mb-md-0">
                          <Image
                            src={imageUrl}
                            alt={fields?.title ?? UITexts.image}
                            width={SIZE.oneEightySeven}
                            height={SIZE.fortyEight}
                          />
                        </div>
                      )}

                      {/* button */}
                      {action && (
                        <div className="flex-shrink-0 align-self-center align-self-md-auto">
                          <Link
                            href={resolvedAction.href}
                            {...getLinkTargetProps(resolvedAction.isInternal)}
                            className="app-btn app-btn--primary rounded-pill px-4 py-2 fw-semibold text-center submit-btn"
                          >
                            {action.title ?? UITexts.readMore}
                          </Link>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
