export interface LinkItem {
  fields: {
    slug: string;
    title: string;
    url?: string;
    isInternal?: boolean;
    link?: LinkItem[];
  };
}

export interface Card {
  fields: {
    slug: string;
    title: string;
    actions?: LinkItem[];
  };
}

export interface SitemapLayoutProps {
  data: {
    cards?: Card[];
  };
}
