//for footer
export interface LinkItem {
	text: string;
	href: string;
	isInternal: boolean;
}

export interface FooterAction {
	fields: {
		slug: string;
		title: string;
		icon?: {
			fields: {
				file: {
					url: string;
				};
			};
		};
	};
}
export interface FooterData {
	fields: {
		footerImg: {
			fields: { file: { url: string } };
		};
		footerSectionLinks: {
			fields: {
				title: string;
				links: {
					fields: {
						title: string;
						url: string;
						isInternal: boolean;
					};
				}[];
			};
		}[];
		footerBottomLinks: {
			fields: {
				title: string;
				url: string;
				isInternal: boolean;
			};
		}[];
		footerSmLink: {
			fields: {
				files: { fields: { file: { url: string } } };
				title: string;
				toolTip?: string;
				url: string;
				isInternal: boolean;
			};
		}[];
		footerCpSection: string;
		actions?: FooterAction;
	};
}

export interface FooterClientProps {
	data?: FooterData | null;
}

//for back to top button
export interface BackToTopFields {
	title: string;
	iconUrl?: string;
}

//for social links
export interface SocialIcon {
	url: string;
}
export interface SocialLinkItem {
	href: string;
	isInternal: boolean;
	label: string;
	title?: string;
	icon: SocialIcon;
	toolTip?: string;
}
export interface SocialLinksProps {
	socialLinks: SocialLinkItem[];
}

export interface DesktopColumnSectionProps {
	title: string;
	data: LinkItem[];
}

export interface MobileColumnSectionProps {
	title: string;
	data: LinkItem[];
}
