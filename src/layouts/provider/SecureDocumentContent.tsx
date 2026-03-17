"use client";

import { documentToReactComponents } from "@contentful/rich-text-react-renderer";
import type { Options } from "@contentful/rich-text-react-renderer";
import { Block, Inline, INLINES } from "@contentful/rich-text-types";
import type { JSX, ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";

import type {
  AssetHyperlinkNode,
  EmbeddedEntryNode,
  HyperlinkNode,
} from "@/types/secureDoc.types";
import { getSafeImageSrc } from "@/utils/commonHelper";
import { SIZE, UITexts } from "@/utils/constants";
import { getPdfUrl } from "@/utils/getPdfUrl";

type SecureDocumentContentProps = {
  data?: {
    primaryContent?: unknown;
  };
};

type EntryFields = {
  link?: Array<{
    fields?: {
      url?: string;
      isInternal?: boolean;
    };
  }>;
  title?: string;
  icon?: {
    fields?: {
      title?: string;
      file?: {
        url?: string;
      };
    };
  };
};

function resolveSecureRoute(
  route: string | undefined,
  persona: string | undefined,
): string | undefined {
  if (!route) return route;

  const normalizedRoute = route.startsWith("/secured-documents/")
    ? route.replace("/secured-documents/", "/secure-documents/")
    : route;

  if (!normalizedRoute.startsWith("/secure-documents/")) {
    return normalizedRoute;
  }

  return persona ? `/${persona}${normalizedRoute}` : normalizedRoute;
}

function getLinkText(children: ReactNode): string {
  if (typeof children === "string") {
    return children;
  }

  if (Array.isArray(children)) {
    return children.join("");
  }

  return "";
}

function isPptOrExcelFile(name?: string): boolean {
  if (!name) return false;

  const lower = name.toLowerCase();
  return (
    lower.endsWith(".ppt") ||
    lower.endsWith(".pptx") ||
    lower.endsWith(".xls") ||
    lower.endsWith(".xlsx")
  );
}

function isMp4File(name?: string): boolean {
  if (!name) return false;
  return name.toLowerCase().endsWith(".mp4");
}

function renderHyperlink(
  node: Inline | Block,
  children: ReactNode,
  persona: string | undefined,
): ReactNode {
  const url = resolveSecureRoute((node as HyperlinkNode).data.uri, persona);
  if (!url) return children;

  const isInternal = url.startsWith("/");

  return (
    <Link
      href={url}
      target={isInternal ? "_self" : "_blank"}
      rel={isInternal ? undefined : UITexts.noopenerNoreferrer}
      className="richtext-link min-text"
    >
      {children}
    </Link>
  );
}

function renderEmbeddedEntry(
  node: Inline | Block,
  persona: string | undefined,
): ReactNode {
  const target = (node as EmbeddedEntryNode).data.target as
    | { fields?: EntryFields }
    | undefined;
  const fields = target?.fields;

  if (!fields) return null;

  const buttonUrl = fields.link?.[0]?.fields?.url;
  const isInternal = fields.link?.[0]?.fields?.isInternal;
  const buttonTitle = fields.title;
  const resolvedButtonUrl = isInternal
    ? resolveSecureRoute(buttonUrl, persona)
    : getSafeImageSrc(buttonUrl);

  if (resolvedButtonUrl) {
    return (
      <Link
        href={resolvedButtonUrl}
        target={isInternal ? "_self" : "_blank"}
        rel={isInternal ? undefined : UITexts.noopenerNoreferrer}
        className="text-white bg-primary rounded-pill fw-semibold secure-doc-button app-btn app-btn-primary"
      >
        {buttonTitle || buttonUrl}
      </Link>
    );
  }

  const imageUrl = fields.icon?.fields?.file?.url;
  if (!imageUrl) return null;

  return (
    <span className="align-items-center ms-2 me-2">
      <Image
        src={getSafeImageSrc(imageUrl)}
        alt={fields.icon?.fields?.title || ""}
        width={SIZE.thirtySix}
        height={SIZE.thirtySix}
      />
    </span>
  );
}

function renderAssetHyperlink(
  node: Inline | Block,
  children: ReactNode,
): ReactNode {
  const assetFields = (node as AssetHyperlinkNode).data.target?.fields;
  const file = assetFields?.file;
  if (!file) return null;

  const fileUrl = file.url;
  const fileName: string | undefined = file.fileName;
  const title: string = assetFields.title ?? fileName ?? "";
  const linkText = getLinkText(children);

  let href: string | undefined;
  if (fileName) {
    href = getPdfUrl(fileName);
  } else if (fileUrl) {
    href = getSafeImageSrc(fileUrl);
  }

  if (!href) return null;
  const isPptOrExcel = isPptOrExcelFile(fileName);
  const isMp4 = isMp4File(fileName);
  const openInSameTab = isPptOrExcel || isMp4;
  return (
    <a
      href={href}
      target={openInSameTab ? undefined : "_blank"}
      rel={openInSameTab ? undefined : UITexts.noopenerNoreferrer}
      download={isPptOrExcel ? fileName : undefined}
      className="secure-doc-pdf-link richtext-link min-text"
      aria-label={title}
    >
      {linkText || title}
    </a>
  );
}

function createRichTextOptions(persona: string | undefined): Options {
  return {
    renderNode: {
      [INLINES.HYPERLINK]: (node: Inline | Block, children: ReactNode) =>
        renderHyperlink(node, children, persona),
      [INLINES.EMBEDDED_ENTRY]: (node: Inline | Block) =>
        renderEmbeddedEntry(node, persona),
      [INLINES.ASSET_HYPERLINK]: (node: Inline | Block, children: ReactNode) =>
        renderAssetHyperlink(node, children),
    },
  };
}

export default function SecureDocumentContent({
  data,
}: Readonly<SecureDocumentContentProps>): JSX.Element {
  const primaryContent = data?.primaryContent || {};
  const pathname = usePathname();
  const persona = pathname.split("/").find(Boolean);
  const richTextOptions = createRichTextOptions(persona);

  return (
    <div className="container-xxl secure-doc-page ">
      <div className="px-md-3 px-1 ">
        {primaryContent && (
          <div className=" secure-doc-content">
            {documentToReactComponents(
              primaryContent as never,
              richTextOptions,
            )}
          </div>
        )}
      </div>
    </div>
  );
}
