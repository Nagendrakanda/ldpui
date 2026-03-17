/* eslint-disable @typescript-eslint/no-explicit-any */
import type { LayoutName } from "./types";
import type { FooterData } from "./footerInterface";
import type { NavbarData } from "./navbar.types";
import type { SubNavContentfulEntry } from "@/utils/subNavConfig";
import type { ContentfulBreadcrumbData } from "@/utils/breadcrumbs/breadcrumbCMSHelper";

export interface SectionData {
  fields?: {
    layout?: LayoutName;
      };
}

export interface DynamicPageProps {
  params: Promise<{ slug: string | string[] }>;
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

export interface PageData {
  fields?: {
    title?: string;
    subTitle?: any;
    sections?: SectionData[];
    cards?: SectionData[];
    bannerImage?: BannerImage | null;
    bannerLogo?: BannerImage | null;
    bannerTitle?: string;
    bannerOverlayColor?: string;
    metaTitle?: string;
			metaDescription?: string;
			metaKeywords?: string;
    isSecured?: boolean; 
    header?: NavbarData | NavbarData[];
    footer?: FooterData | FooterData[];
    subHeader?: SubNavEntry | SubNavEntry[];
    breadCrumb?: BreadcrumbEntry | BreadcrumbEntry[];
    memberTransferData?: { fields?: import("@/types/memberTransfer.types").MemberTransferFields };
  lastUpdatedDate?: string;
  };
}

export interface SubNavEntry {
  fields?: {
    links?: SubNavContentfulEntry[];
  };
}

export type BreadcrumbEntry = ContentfulBreadcrumbData;
