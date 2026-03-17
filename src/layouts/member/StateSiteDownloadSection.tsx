import Image from "next/image";
import Link from "next/link";
import {
  documentToReactComponents,
  Options,
} from "@contentful/rich-text-react-renderer";
import { INLINES } from "@contentful/rich-text-types";
import { CardCategory } from "@/types/cardsWithIconsSection.types";
import {
  DownloadUsAction,
  DownloadUsLayoutProps,
} from "@/types/stateSiteDownloadtypes";
import { SIZE, UITexts } from "@/utils/constants";
import {
  getLinkTargetProps,
  getSafeImageSrc,
  isExternalLink,
} from "@/utils/commonHelper";
import "@/styles/StateSiteDownloadSection.css";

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

const getActionHref = (action?: DownloadUsAction) =>
  action?.fields?.url || action?.fields?.link?.[0]?.fields?.url || "#";

const DownloadUsLayout = ({ data }: DownloadUsLayoutProps) => {
  if (!data) return null;

  const cards = data.cards ?? [];

  const primaryImageUrl = data?.primaryImage?.[0]?.fields?.file?.url
    ? getSafeImageSrc(data.primaryImage[0].fields.file.url)
    : "";

  const subImages = data?.subImages ?? [];
  const actions = data?.actions ?? [];

  const reversedActions = [...actions].reverse();

  return (
    <section className="container-xxl bottom-styles state-site-download-section">
      <div className="row g-4 py-0 px-1 px-md-3 mt-md-0">
        {/* Title */}
        {data.title && (
          <div className="col-12">
            <h2 className="text-primary text-h2">{data.title}</h2>
          </div>
        )}

        {/* Description */}
        {data.description && (
          <div className="col-12">
            <div className="card-content-layout">
              {documentToReactComponents(data.description, richTextOptions)}
            </div>
          </div>
        )}

        {/* QR code and buttons */}
        {(primaryImageUrl || subImages.length > 0) && (
          <div className="col-12 download-buttons">
            <div className="download-media-group">
              {primaryImageUrl && (
                <div className="download-qr-wrapper">
                  <Image
                    src={primaryImageUrl}
                    alt={
                      data?.primaryImage?.[0]?.fields?.description ||
                      data.title ||
                      UITexts.image
                    }
                    width={SIZE.twoHundred}
                    height={SIZE.twoHundred}
                    className="img-fluid flex-shrink-0 qr-code"
                  />
                </div>
              )}
              {subImages.length > 0 && (
                <div className="download-store-buttons">
                  {subImages.map((subImage, index) => {
                    const badgeUrl = subImage?.fields?.file?.url
                      ? getSafeImageSrc(subImage.fields.file.url)
                      : null;

                    const action = reversedActions[index] as
                      | DownloadUsAction
                      | undefined;
                    const href = getActionHref(action);
                    const external = isExternalLink(href);

                    const altText =
                      subImage?.fields?.description ||
                      subImage?.fields?.title ||
                      UITexts.download;

                    if (!badgeUrl) return null;

                    return (
                      <Link
                        key={`${subImage?.sys?.id ?? index}`}
                        href={href}
                        {...getLinkTargetProps(!external)}
                        className="download-store-link"
                        aria-label={altText}
                      >
                        <Image
                          src={badgeUrl}
                          alt={altText}
                          width={SIZE.oneHundredAndThirtyFive}
                          height={SIZE.fourty}
                          className="img-fluid"
                        />
                      </Link>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}

        {cards.length === 0 && (
          <p className="text-center text-muted">
            {UITexts.noCategoriesAvailable}
          </p>
        )}

        {/* Cards */}
        {cards.map((card: CardCategory, index) => {
          const cardActions = card?.fields?.actions as unknown as
            | DownloadUsAction[]
            | undefined;
          const firstAction = cardActions?.[0];
          const cardHref = getActionHref(firstAction);
          const iconUrl =
            card?.fields?.icons?.[0]?.fields?.icon?.fields?.file?.url &&
            getSafeImageSrc(
              card.fields?.icons[0]?.fields?.icon?.fields?.file?.url,
            );

          const hasButton = !!firstAction?.fields?.title;

          return (
            <div key={`${card.sys.id}-${index}`} className="col-12 d-flex">
              <div className="rounded-4 w-100 h-100">
                <div className="d-flex flex-column">
                  {iconUrl && (
                    <Image
                      src={iconUrl}
                      alt=""
                      width={SIZE.fourtyFour}
                      height={SIZE.fourtyFour}
                      className="img-contain"
                    />
                  )}

                  <p className="fw-semibold text-primary mb-3 customh3">
                    {card?.fields?.title}
                  </p>

                  {card?.fields?.subTitle && (
                    <div className="text-secondary text-body flex-grow-1">
                      {documentToReactComponents(
                        card.fields.subTitle,
                        richTextOptions,
                      )}
                    </div>
                  )}

                  {/* Button — shown whenever action has a title, regardless of href value */}
                  {hasButton && (
                    <div>
                      <Link
                        href={cardHref}
                        className="btn app-btn app-btn--primary rounded-5 button-text login-btn px-5 py-3"
                        aria-label={`${UITexts.readMore} ${card?.fields?.title ?? ""}`}
                      >
                        {firstAction?.fields?.title || UITexts.readMore}
                      </Link>
                    </div>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
};

export default DownloadUsLayout;
