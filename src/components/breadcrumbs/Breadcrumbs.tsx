"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import "@/styles/Breadcrumbs.css";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faChevronRight } from "@fortawesome/free-solid-svg-icons";
import { BreadcrumbItem } from "@/utils/breadcrumbs/breadcrumbCMSHelper";
import { UITexts } from "@/utils/constants";

export default function Breadcrumbs({ breadcrumbsData }: Readonly<{ breadcrumbsData?: BreadcrumbItem[] }>) {
	const pathname = usePathname();
	const needsTruncate = (_label: string) => false;
	const truncateLabel = (label: string) => label;

	const currentCrumbs: BreadcrumbItem[] = [];
	const segments = pathname.split("/").filter(Boolean);

	const homeCrumb = breadcrumbsData?.find((crumb: BreadcrumbItem) => crumb.path === "/");
	if (homeCrumb) {
		currentCrumbs.push(homeCrumb);
	}

	let buildPath = "";
	for (const segment of segments) {
		buildPath += `/${segment}`;
		const matchedCrumb = breadcrumbsData?.find((crumb: BreadcrumbItem) => crumb.path === buildPath);
		if (matchedCrumb) {
			currentCrumbs.push(matchedCrumb);
		}
	}

	const hasTitleCrumb = currentCrumbs.length > 1;

	if (!hasTitleCrumb) {
		return null;
	}

	return (
		<nav aria-label={UITexts.breadcrumb} className="py-2 bg-breadcrumbs">
			<div className="container-xxl">
				<div className="px-md-3 px-1 ">
					{/* Desktop View */}
					<ol className="breadcrumb d-md-flex align-items-center gap-2">
						{currentCrumbs.length > 1 &&
							currentCrumbs.map((crumb, index) => {
								const isLast = index === currentCrumbs.length - 1;
								return (
									<li
										key={crumb.label}
										className={`breadcrumb-item ps-0 ${isLast ? "breadcrumb-current" : ""}`}
									>
										{index === currentCrumbs.length - 1 ? (
											<span
												aria-current="page"
												className={`breadcrumb-current-label ${
													needsTruncate(crumb.label) ? "breadcrumb-ellipsis" : ""
												}`}
												title={needsTruncate(crumb.label) ? crumb.label : undefined}
											>
												{crumb.label}
											</span>
										) : (
											<>
												<Link
													href={crumb.path}
													className={`text-secondary text-decoration-underline text-primary breadcrumb-title ${
														needsTruncate(crumb.label) ? "breadcrumb-ellipsis" : ""
													}`}
													title={needsTruncate(crumb.label) ? crumb.label : undefined}
												>
													{truncateLabel(crumb.label)}
												</Link>
												<span aria-hidden className="mx-md-2 text-secondary text-primary ">
													<FontAwesomeIcon
														icon={faChevronRight}
														size="sm"
														className="icon-props"
													/>
												</span>
											</>
										)}
									</li>
								);
							})}
					</ol>
				</div>
			</div>
		</nav>
	);
}
