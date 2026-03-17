"use client";

import { ContentWithImageSectionProps } from "@/types/cardsWithIconsSection.types";
import {
  documentToReactComponents,
  Options,
} from "@contentful/rich-text-react-renderer";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faAngleLeft } from "@fortawesome/free-solid-svg-icons";
import "@/styles/NewsSectionLayout.css";
import { BLOCKS, INLINES } from "@contentful/rich-text-types";
import {
  getLinkTargetProps,
  getSafeImageSrc,
  isExternalLink,
} from "@/utils/commonHelper";
import Link from "next/link";
import { UITexts } from "@/utils/constants";
const richTextOptions: Options = {
  renderNode: {
    [BLOCKS.HEADING_1]: (_, children) => (
      <h1 className="card-content-layout-heading text-primary">{children}</h1>
    ),
    [BLOCKS.HEADING_2]: (_, children) => (
      <h2 className="card-content-layout-heading text-primary">{children}</h2>
    ),
    [BLOCKS.HEADING_3]: (_, children) => (
      <p className="customh3 card-content-layout-heading text-primary">{children}</p>
    ),
    [BLOCKS.HEADING_4]: (_, children) => (
      <p className="customh4 card-content-layout-heading text-primary">{children}</p>
    ),
    [BLOCKS.HEADING_5]: (_, children) => (
      <p className="customh5 card-content-layout-heading text-primary">{children}</p>
    ),
    [BLOCKS.HEADING_6]: (_, children) => (
      <h2 className="card-content-layout-heading text-primary">{children}</h2>
    ),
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
const ContentWithImageSection = ({ data }: ContentWithImageSectionProps) => {
  const { title, primaryImage, description, actions } = data;

  const imageUrl = primaryImage?.[0]?.fields?.file?.url
    ? getSafeImageSrc(primaryImage?.[0].fields?.file?.url)
    : null;

  const router = useRouter();
  const pathname = usePathname();
  const handleBackClick = () => {
    const segments = pathname.split("/").filter(Boolean);
    if (segments.length > 1) {
      const parentPath = `/${segments.slice(0, -1).join("/")}`;
      router.push(parentPath, { scroll: true });
      return;
    }
    router.push("/", { scroll: true });
  };

  return (
    <div className="container-xxl py-0">
      <div className="px-md-3 mx-1 mt-2 bottom-styles">
        {imageUrl && (
          <div className="row">
            <div className="col-12 col-lg-9 margin-30">
              <div className="ratio ratio-3x1 overflow-hidden health-card-image">
                <Image
                  src={imageUrl}
                  alt={title || UITexts.image}
                  fill
                  className="object-fit-cover"
                  priority
                />
              </div>
            </div>
          </div>
        )}

        <div className="mb-4 fs-6 card-content-layout">
          {description &&
            documentToReactComponents(description, richTextOptions)}
        </div>

        {actions && actions.length > 0 && (
          <button
            onClick={handleBackClick}
            className="back-button rounded-pill align-items-center mb-4 min-text fw-semibold mt-4 text-center back-btn-padding"
          >
            <FontAwesomeIcon icon={faAngleLeft} className="ms-0 me-0" />
            <span> {actions[0]?.fields?.title}</span>
          </button>
        )}
      </div>
    </div>
  );
};

export default ContentWithImageSection;
