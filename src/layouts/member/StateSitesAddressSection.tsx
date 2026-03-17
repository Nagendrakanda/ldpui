import { documentToReactComponents } from "@contentful/rich-text-react-renderer";
import type { Options } from "@contentful/rich-text-react-renderer";
import { INLINES } from "@contentful/rich-text-types";
import Link from "next/link";
import { getLinkTargetProps, isExternalLink } from "@/utils/commonHelper";
import "@/styles/NewsSectionLayout.css";
import type { StateSiteSectionProps } from "@/types/statePages.types";
import "@/styles/StateSiteAddressSection.css";

const richTextOptions: Options = {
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
		[INLINES.HYPERLINK]: (node, children) => {
			const url = node.data.uri;
			const external = isExternalLink(url);
			return (
				<Link href={url} {...getLinkTargetProps(!external)} className="text-primary link-element">
					{children}
				</Link>
			);
		},
	},
};

const renderRich = (value?: Parameters<typeof documentToReactComponents>[0]) =>
	value ? documentToReactComponents(value, richTextOptions) : null;

export default function StateSitesAddressSection({ data }: Readonly<StateSiteSectionProps>) {
	if (!data) return null;

	const { title, subTitle, description, primaryContent, secondaryContent } = data;
	const backgroundColor = data?.sectionBackgroundColor?.match(/#[0-9a-fA-F]{3,8}/)?.[0] ?? "white";

	return (
		<section id="contact-us" className="contact-section" style={{ backgroundColor }}>
			<div className="container-xxl">
				<div className="px-md-3 px-1">
					{title && <h2 className="text-primary fw-semibold title-spacing text-h2 ">{title}</h2>}

					<div className="row mb-4 content-gap">
						<div className="col-12 col-lg-6 text-body">
							{subTitle && <div className="mb-2 contact-address text-body">{renderRich(subTitle)}</div>}
							{subTitle && secondaryContent && description && (
								<hr className="my-3 state-sites-address-divider" />
							)}
							{description && <div className="text-body">{renderRich(description)}</div>}
						</div>

						<div className="col-12 col-lg-6">
							{primaryContent && (
								<div className="contact-address text-body">{renderRich(primaryContent)}</div>
							)}
						</div>
					</div>
				</div>

				<div className="px-md-3 px-1">
					{secondaryContent && <hr className="my-3" />}

					{secondaryContent && (
						<div className="contact-address text-body">{renderRich(secondaryContent)}</div>
					)}
				</div>
			</div>
		</section>
	);
}
