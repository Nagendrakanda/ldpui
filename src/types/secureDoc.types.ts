import type { Document, Inline } from "@contentful/rich-text-types";
import type { Entry } from "contentful";

export interface SecureDocTokenWatcherProps {
  slug: string;
}

export interface SecureDocRouteParams {
  slug: string;
}

export type SecureDocPageProps = Readonly<{
  params: Promise<SecureDocRouteParams>;
}>;

export interface SecureDocumentFields {
  title?: string;
  description?: Document;
  documents?: Document;
  bannerImage?: BannerImage;
}
export interface BannerImage {
  fields: {
    title?: string;
    description: any;
    file: {
      url: string;
    };
  };
}

export interface SecureDocSkeleton {
  contentTypeId: "secureDoc";
  fields: SecureDocumentFields;
}

export type SecureDocEntry = Entry<SecureDocSkeleton>;

export interface HyperlinkNode extends Inline {
  data: { uri?: string };
}

export interface EmbeddedEntryIconFields {
  icon?: {
    fields?: {
      file?: { url?: string };
      title?: string;
    };
  };
}

export interface EmbeddedEntryNode extends Inline {
  data: { target?: { fields?: EmbeddedEntryIconFields } };
}

export interface AssetFileFields {
  url?: string;
  fileName?: string;
  contentType?: string;
}

export interface AssetFields {
  file?: AssetFileFields;
  title?: string;
}

export interface AssetHyperlinkNode extends Inline {
  data: { target?: { fields?: AssetFields } };
}

export interface SecureDocTokenWatcherProps {
  slug: string;
  isSecure: boolean;
}
export type SecureDocumentLookupResponse = {
  slug: string | null;
  parentRoute: string | null;
};