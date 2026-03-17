"use client";
import { documentToReactComponents } from "@contentful/rich-text-react-renderer";
import FormComponent from "@/components/FormComponent";
import {
  Block,
  Document,
  INLINES,
  Inline,
  BLOCKS,
  MARKS,
  Node,
} from "@contentful/rich-text-types";
import Link from "next/link";
import "@/styles/DynamicForm.css";
import "@/styles/AccordiansAndCards.css";
import Image from "next/image";
import { DynamicFormData } from "@/types/dynamicForm.types";
import { SIZE, UITexts } from "@/utils/constants";
import CardLinks from "@/components/CardLinks";
import { getLinkTarget, getSafeImageSrc } from "@/utils/commonHelper";
import { getPdfUrl } from "@/utils/getPdfUrl";
const isPdfFile = (fileName?: string) =>
  fileName?.toLowerCase().endsWith(".pdf");
import { useIsMobile } from "@/utils/useIsMobile";
type EmbeddedEntryRendererProps = {
  isMobile: boolean;
};

const getCardHeaderFromContent = (
  content?: Document,
  existingTitle?: string,
): {
  iconUrl?: string;
  iconAlt?: string;
  titleFromContent?: string;
  trimmedContent?: Document;
} => {
  if (!content?.content?.length) return { trimmedContent: content };

  const [firstNode, ...remainingNodes] = content.content;
  if (firstNode?.nodeType !== BLOCKS.PARAGRAPH) {
    return { trimmedContent: content };
  }

  const paragraphNodes = (firstNode as Block).content ?? [];

  let iconUrl: string | undefined;
  let iconAlt = "";
  const hasInlineIcon = paragraphNodes.some((child: Node) => {
    if (child.nodeType !== UITexts.embeddedEntryInline) return false;
    const entryContentType = (
      child as {
        data?: {
          target?: {
            sys?: { contentType?: { sys?: { id?: string } } };
            fields?: Record<string, unknown>;
          };
        };
      }
    ).data?.target?.sys?.contentType?.sys?.id;
    if (entryContentType !== "iconText") return false;

    const iconFields = (
      child as { data?: { target?: { fields?: Record<string, unknown> } } }
    ).data?.target?.fields as
      | { icon?: { fields?: { file?: { url?: string }; title?: string } } }
      | undefined;

    iconUrl = iconFields?.icon?.fields?.file?.url;
    iconAlt = iconFields?.icon?.fields?.title || "";
    return true;
  });

  const titleFromContent = paragraphNodes
    .filter((child: Node) => child.nodeType === "text")
    .map((child: Node) => (child as { value?: string }).value ?? "")
    .join("")
    .trim();

  const hasDuplicateTitle =
    !!existingTitle &&
    !!titleFromContent &&
    existingTitle.trim().toLowerCase() ===
      titleFromContent.trim().toLowerCase();
  const shouldTrimFirstParagraph = hasInlineIcon || hasDuplicateTitle;
  return {
    iconUrl,
    iconAlt,
    titleFromContent,
    trimmedContent: shouldTrimFirstParagraph
      ? { ...content, content: remainingNodes }
      : content,
  };
};

const richTextHeadingOptions = {
	renderNode: {
		[BLOCKS.HEADING_2]: (_node: Node, children: React.ReactNode) => (
			<p className="customh2 text-primary text-h2 ">{children}</p>
		),
	},
};

const descriptionOptions = {
	renderText: (text: string) => {
		const counts = new Map<string, number>();
		return text.split("\n").reduce((children: React.ReactNode[], segment, index) => {
			const currentCount = counts.get(segment) ?? 0;
			counts.set(segment, currentCount + 1);
			const key = `${segment}-${currentCount}`;
			return [...children, index > 0 && <br key={`br-${key}`} />, segment];
		}, []);
	},
	renderNode: {
		...richTextHeadingOptions.renderNode,
		[BLOCKS.PARAGRAPH]: (node: Node, children: React.ReactNode) => {
			const paragraphNode = node as Block;
			const content = paragraphNode.content ?? [];
			const hasInlineEmbedded = content.some((child: Node) => child.nodeType === UITexts.embeddedEntryInline);
			const hasNonWhitespaceText = content.some(
				(child: Node) => child.nodeType === "text" && (child as { value?: string }).value?.trim(),
			);

      if (hasInlineEmbedded && !hasNonWhitespaceText) {
        const linkEntryNode = content.find((child: Node) => {
          if (child.nodeType !== UITexts.embeddedEntryInline) return false;
          const contentType = (
            child as {
              data?: {
                target?: { sys?: { contentType?: { sys?: { id?: string } } } };
              };
            }
          ).data?.target?.sys?.contentType?.sys?.id;
          return contentType === "link";
        });

        const linkFields = (
          linkEntryNode as {
            data?: { target?: { fields?: Record<string, unknown> } };
          }
        )?.data?.target?.fields as
          | {
              title?: string;
              url?: string;
              slug?: string;
              isInternal?: boolean;
              files?: {
                fields?: { file?: { fileName?: string; url?: string } };
              };
            }
          | undefined;

        const file = linkFields?.files?.fields?.file;
        const fileName = file?.fileName;
        const fileUrl = file?.url;
        const url = linkFields?.url || linkFields?.slug;
        const title = linkFields?.title;
        const isInternal = linkFields?.isInternal ?? false;
        let link = getSafeImageSrc(url);
        if (fileUrl) {
          link = isPdfFile(fileName)
            ? getPdfUrl(fileName)
            : getSafeImageSrc(fileUrl);
        }

        if (link && title && isPdfFile(fileName)) {
          return (
            <Link
              href={link}
              target={getLinkTarget(isInternal)}
              rel={isInternal ? "" : UITexts.noopenerNoreferrer}
              className="compliance-pdf-card compliance-pdf-link text-primary d-inline-flex align-items-center gap-2"
            >
              {content.map((child: Node, index: number) => {
                if (child.nodeType !== UITexts.embeddedEntryInline) return null;
                const entryFields = (
                  child as {
                    data?: {
                      target?: {
                        fields?: Record<string, unknown>;
                        sys?: { contentType?: { sys?: { id?: string } } };
                      };
                    };
                  }
                ).data?.target?.fields as
                  | {
                      title?: string;
                      icon?: {
                        fields?: { file?: { url?: string }; title?: string };
                      };
                      slug?: string;
                    }
                  | undefined;

                const entryContentType = (
                  child as {
                    data?: {
                      target?: {
                        sys?: { contentType?: { sys?: { id?: string } } };
                      };
                    };
                  }
                ).data?.target?.sys?.contentType?.sys?.id;

                if (entryContentType === "iconText") {
                  const imageUrl = entryFields?.icon?.fields?.file?.url;
                  if (!imageUrl) return null;
                  const iconSlug =
                    entryFields?.slug?.toLowerCase() ||
                    entryFields?.icon?.fields?.title?.toLowerCase() ||
                    "";
                  const iconSize = iconSlug.includes("pdf")
                    ? SIZE.thirtySix
                    : SIZE.twentyFour;

                  return (
                    <Image
                      key={`image-${imageUrl}-${index}`}
                      src={getSafeImageSrc(imageUrl)}
                      alt={entryFields?.icon?.fields?.title || ""}
                      width={iconSize}
                      height={iconSize}
                    />
                  );
                }

                if (entryContentType === "link") {
                  return <span key={`${title}-${index}`}>{title}</span>;
                }

                return null;
              })}
            </Link>
          );
        }
      }

      return <p>{children}</p>;
    },
    [INLINES.EMBEDDED_ENTRY]: (node: Node) => {
      const fields = node.data.target?.fields;
      if (!fields) return null;

      const imageUrl = fields?.icon?.fields?.file?.url;
      const iconSlug =
        fields?.slug?.toLowerCase() ||
        fields?.icon?.fields?.title?.toLowerCase() ||
        "";
      const iconSize = iconSlug.includes("pdf")
        ? SIZE.thirtySix
        : SIZE.twentyFour;
      const contentType = node?.data?.target?.sys?.contentType?.sys?.id;

      if (contentType === "iconText") {
        if (!imageUrl) return null;
        return (
          <Image
            src={getSafeImageSrc(imageUrl)}
            alt={fields?.icon?.fields?.title || ""}
            width={iconSize}
            height={iconSize}
          />
        );
      }

      if (contentType !== "link") return null;

      const file = fields?.files?.fields?.file;
      const fileName = file?.fileName;
      const fileUrl = fields?.files?.fields?.file?.url;
      const link =
        fileName && isPdfFile(fileName)
          ? getPdfUrl(fileName)
          : getSafeImageSrc(fileUrl);
      const title = fields?.title;
      const isInternal = fields?.isInternal ?? false;
      if (!link || !title || !isPdfFile(fileName)) return null;

      return (
        <Link
          href={link}
          target={getLinkTarget(isInternal)}
          rel={isInternal ? "" : UITexts.noopenerNoreferrer}
          className="compliance-pdf-link text-primary d-inline-flex align-items-center gap-2"
        >
          {imageUrl && (
            <Image
              src={getSafeImageSrc(imageUrl)}
              alt={fields?.icon?.fields?.title || ""}
              width={iconSize}
              height={iconSize}
            />
          )}
          <span>{title}</span>
        </Link>
      );
    },
    [BLOCKS.EMBEDDED_ENTRY]: (node: Node) => {
      const fields = node.data.target?.fields;
      if (!fields) return null;
      const contentType = node?.data?.target?.sys?.contentType?.sys?.id;

      let cards = Array.isArray(fields?.cards) ? fields.cards : [];
      if (contentType === "card") {
        cards = [{ sys: node?.data?.target?.sys, fields }];
      }
      if (contentType === "cards" && cards.length === 0) {
        cards = [{ fields }];
      }

      if (cards.length > 0) {
        return (
          <div className="dynamic-form-cards">
            {cards.map(
              (
                card: {
                  sys?: { id?: string };
                  fields?: Record<string, unknown>;
                },
                index: number,
              ) => {
                const cardFields = card?.fields ?? {};
                const title = cardFields?.title as string | undefined;
                const content = cardFields?.content as Document | undefined;
                const cardHeader = getCardHeaderFromContent(content, title);
                const normalizedContent = cardHeader?.trimmedContent;
                const resolvedTitle = title || cardHeader?.titleFromContent;
                const icon = cardFields?.icon as {
                  fields?: { file?: { url?: string }; title?: string };
                };
                const iconUrl = icon?.fields?.file?.url || cardHeader?.iconUrl;
                const iconAlt =
                  icon?.fields?.title || cardHeader?.iconAlt || "";

                return (
                  <div
                    key={card?.sys?.id ?? `card-${index}`}
                    className="dynamic-form-card"
                  >
                    {iconUrl && (
                      <div className="dynamic-form-card-icon">
                        <Image
                          src={getSafeImageSrc(iconUrl)}
                          alt={iconAlt}
                          width={SIZE.thirtySix}
                          height={SIZE.thirtySix}
                        />
                      </div>
                    )}
                    <div className="dynamic-form-card-body">
                      {resolvedTitle && (
                        <b className="dynamic-form-card-title">
                          {resolvedTitle}
                        </b>
                      )}
                      {normalizedContent &&
                        documentToReactComponents(
                          normalizedContent,
                          descriptionOptions,
                        )}
                    </div>
                  </div>
                );
              },
            )}
          </div>
        );
      }

      const imageUrl = fields?.icon?.fields?.file?.url;
      const iconSlug =
        fields?.slug?.toLowerCase() ||
        fields?.icon?.fields?.title?.toLowerCase() ||
        "";
      const iconSize = iconSlug.includes("pdf")
        ? SIZE.thirtySix
        : SIZE.twentyFour;

      const file = fields?.files?.fields?.file;
      const fileName = file?.fileName;
      const fileUrl = file?.url;
      const url = fields?.url || fields?.slug;
      const title = fields?.title;
      const isInternal = fields?.isInternal ?? false;
      let link = getSafeImageSrc(url);
      if (fileUrl) {
        link = isPdfFile(fileName)
          ? getPdfUrl(fileName)
          : getSafeImageSrc(fileUrl);
      }
      if (!link || !title || !isPdfFile(fileName)) return null;

      return (
        <Link
          href={link}
          target={getLinkTarget(isInternal)}
          rel={isInternal ? "" : UITexts.noopenerNoreferrer}
          className="compliance-pdf-link text-primary d-inline-flex align-items-center gap-2"
        >
          {imageUrl && (
            <Image
              src={getSafeImageSrc(imageUrl)}
              alt={fields?.icon?.fields?.title || ""}
              width={iconSize}
              height={iconSize}
            />
          )}
          <span>{title}</span>
        </Link>
      );
    },
  },
};
function createEmbeddedEntryRenderer({ isMobile }: EmbeddedEntryRendererProps) {
  return (node: Block | Inline) => {
    const fields = node?.data?.target?.fields;
    const ImageUrl = fields?.icon?.fields?.file?.url;
    if (!ImageUrl) return null;

    return (
      <span className="align-items-center rich-text-icon">
        <Image
          src={getSafeImageSrc(ImageUrl)}
          alt={fields?.icon?.fields?.title}
          width={isMobile ? SIZE.twentyFour : SIZE.thirtySix}
          height={isMobile ? SIZE.twentyFour : SIZE.thirtySix}
          className="responsive-icon me-3"
        />
      </span>
    );
  };
}

const createOptions = (
  embeddedEntryRenderer: (node: Block | Inline) => React.ReactNode,
) => ({
  renderText: (text: string) => {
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
  renderMark: {
    [MARKS.BOLD]: (text: React.ReactNode) => (
      <span className="rich-text-bold text-primary fw-semibold mb-3 d-inline-block mt-2">
        {text}
      </span>
    ),
  },
  renderNode: {
    [INLINES.EMBEDDED_ENTRY]: embeddedEntryRenderer,
    [BLOCKS.PARAGRAPH]: (node: Node, children: React.ReactNode) => (
      <p className="mb-0">{children}</p>
    ),
    [BLOCKS.HEADING_4]: (node: Node, children: React.ReactNode) => {
      const hasInlineEntry = (node as Block).content?.some(
        (child) => child.nodeType === INLINES.EMBEDDED_ENTRY,
      );
      if (hasInlineEntry) {
        return (
          <p className="text-primary fw-semibold d-flex align-items-center gap-2">
            {children}
          </p>
        );
      }
      return <p className="customh3 text-primary fw-semibold">{children}</p>;
    },
  },
});

export default function DynamicFormComponent({
  data,
}: Readonly<{ data: DynamicFormData }>) {
  const sections = data?.sections ?? [];
  if (sections.length === 0) return <div></div>;
  const isMobile = useIsMobile();

  const embeddedEntryRenderer = createEmbeddedEntryRenderer({ isMobile });

  const options = createOptions(embeddedEntryRenderer);

  const cards = data.cards || [];
  const dynamicStyles = data?.theme?.[0]?.fields?.dynamicStyles || {};
  const cardPosition = dynamicStyles?.position;
  const hasBorder = dynamicStyles?.cardBorder === "true";
  const infoBackground = dynamicStyles?.background === "false";
  const shadow = dynamicStyles?.cardShadow === "true";
  const hasColumn = dynamicStyles?.column === "true";

  const hasBottomContent =
    !!data.primaryContent || (cardPosition !== UITexts.top && cards.length > 0);

  const renderCards = () => (
    <div className="row g-4 align-items-stretch mb-3 mt-3">
      {cards?.map((card) => {
        const cardFields = card?.fields;
        if (!cardFields) return null;
        const linkSection = cardFields?.linkSection;
        return (
          <div
            key={card?.sys?.id}
            className={`${hasColumn ? "col-md-6" : ""} d-flex`}
          >
            <div
              className={`rounded-4 ${hasBorder ? "compliance-card mt-0" : ""}
              ${hasBorder ? "border" : ""} 
              ${shadow ? "shadow-sm" : ""}
              h-100 w-100 d-flex flex-column 
              `}
						>
							{cardFields.title && <p className="customh5 `expand-style text-primary">{cardFields.title}</p>}
							{cardFields.content && (
								<div
									className={`card-content text-body address-content ${hasBorder ? "line-clamp-3 card-min-height" : ""}`}
								>
									{documentToReactComponents(cardFields?.content, options)}
								</div>
							)}
							{linkSection && linkSection.length > 0 && (
								<div className="mt-auto">{linkSection && <CardLinks linkSection={linkSection} />}</div>
							)}
						</div>
					</div>
				);
			})}
		</div>
	);

  return (
    <div className="container-xxl">
      <div className="px-md-3 px-1">
        {cardPosition === UITexts.top && cards.length > 0 && (
          <div>{renderCards()}</div>
        )}

				<div>
					{data.title && <p className="customh3 text-primary custom-heading">{data.title}</p>}
					{/*mt-5 for libertys-compliance-program*/}
					{data.subTitle && (
						<div className="mb-4 text-body address-content">
							{documentToReactComponents(data.subTitle, richTextHeadingOptions)}
						</div>
					)}
					{data.description && (
						<div className="mb-4 text-body address-content">
							{documentToReactComponents(data.description, descriptionOptions)}
						</div>
					)}
				</div>

        <div className="row">
          {/* Form Section */}
          <div className={`first-gap ${hasBorder ? "mb-4" : ""}`}>
            <FormComponent
              data={{
                sections,
                cards,
              }}
            />
          </div>

          {hasBottomContent && (
            <div
              className={`p-4 card-content rounded-4 bottom-styles
      ${infoBackground ? "bg-faq-open" : ""}`}
            >
              {data?.primaryContent && (
                <div aria-live="polite" className="address-content">
                  {documentToReactComponents(data?.primaryContent, options)}
                </div>
              )}

              {cardPosition !== UITexts.top && cards.length > 0 && (
                <div className="">{renderCards()}</div>
              )}
            </div>
          )}
        </div>

        {data?.secondaryContent && (
          <div className="row">
            <div className="col-12">
              <div
                className="bg-light p-4 rounded address-content"
                aria-live="polite"
              >
                {documentToReactComponents(data?.secondaryContent)}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
