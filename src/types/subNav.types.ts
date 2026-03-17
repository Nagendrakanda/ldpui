import { Entry, EntryCollection, EntrySkeletonType } from "contentful";

// Contentful Schema Types
export interface ContentfulLinkSkeleton extends EntrySkeletonType {
	contentTypeId: "link";
	fields: {
		title: string;
		url?: string;
		isInternal?: boolean;
		linkedFormSlug?: string;
		slug?: string;
		links?: Entry<ContentfulLinkSkeleton>[];
	};
}

export type ContentfulLinkEntry = Entry<ContentfulLinkSkeleton>;

export interface ContentfulSectionSkeleton extends EntrySkeletonType {
	contentTypeId: "linkSection";
	fields: {
		title: string;
		slug: string;
		links?: ContentfulLinkEntry[];
	};
}

export type ContentfulSectionEntry = Entry<ContentfulSectionSkeleton>;

export interface ContentfulNavbarSkeleton extends EntrySkeletonType {
	contentTypeId: "linkSection";
	fields: {
		title?: string;
		slug?: string;
		links?: ContentfulSectionEntry[];
	};
}

export type ContentfulNavbarEntry = Entry<ContentfulNavbarSkeleton>;

export type ContentfulNavbarCollection = EntryCollection<ContentfulNavbarSkeleton>;

// Transformed UI Types
export interface NavLink {
	text: string;
	href: string;
	slug?: string;
	linkedFormSlug?: string;
	isInternal?: boolean;
}

export interface NavItem {
	text: string;
	href?: string;
	slug?: string;
	linkedFormSlug?: string;
	dropDown?: NavLink[];
	isInternal?: boolean;
}

export interface NavSection {
	title: string;
	items?: NavItem[];
	subNavbarAlignment?: "Left" | "Center" | "Right";
}

export interface SubNavbarMobileProps {
	items: NavItem[];
	pathname: string;
	openMenuKey: string | null;
	handleMenuToggle: (key: string) => void;
	handleMenuClose: () => void;
}

export interface SubNavbarClientProps {
	subNavConfig: SubNavDynamic;
}

export interface SubNavbarMobileProps {
	items: NavItem[];
	pathname: string;
	openMenuKey: string | null;
	handleMenuToggle: (key: string) => void;
	handleMenuClose: () => void;
}

export type SubNavDynamic = Record<string, NavSection>;
