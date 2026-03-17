export interface SearchResult {
  sys: {
    id: string;
    contentType: {
      sys: {
        id: string;
      };
    };
  };
  fields: SearchResultFields;
}

export interface SearchLayoutProps {
  data?: SearchLayoutData;
}

export type SearchState =
  | "loading"
  | "error"
  | "empty"
  | "no-results"
  | "success";

export interface SearchResultFileField {
  file?: {
    contentType?: string | null;
    url?: string | null;
    fileName?: string | null;
  } | null;
  files?: {
    fields?: {
      file?: {
        contentType?: string | null;
        url?: string | null;
        fileName?: string | null;
      } | null;
    } | null;
  } | null;
}

export interface SearchResultFields extends SearchResultFileField {
  title?: string;
  name?: string;
  slug?: string;
  description?: string;
  content?: string;
  parentRoute?: string;
  routeName?: string;
  layout?: string;
  metaDescription?: string;
  [key: string]: unknown;
}

export interface SearchLayoutImageFile {
  fields?: {
    file?: {
      url?: string | null;
    } | null;
  } | null;
}

export interface SearchLayoutData {
  bulletPoints?: unknown;
  secondaryImage?: SearchLayoutImageFile[];
  image?: SearchLayoutImageFile[];
}


export type SearchEntry = {
  fields?: {
    slug?: string;
    isSecured?: boolean;
    parentRoute?: string;
    title?: string;
    name?: string;
    description?: string;
    routeName?: string;
    [key: string]: unknown;
  };
  sys?: {
    id?: string;
    contentType?: {
      sys?: {
        id?: string;
      };
    };
  };
};


export type SearchContentResult = {
  type: "page" | "section" | "newsLetters";
  title: string;
  metaDescription: string;
  metaTitle: string;
  metaKeywords: string;
  slug: string;
  route: string;
};

export type SearchFileResult = {
  type: "file";
  title: string;
  url: string;
  contentType: string;
  fileName: string;
};

export type ContentfulFields = Record<string, unknown>;



export type SearchApiResponse = {
  content?: SearchContentResult[];
  files?: SearchFileResult[];
};