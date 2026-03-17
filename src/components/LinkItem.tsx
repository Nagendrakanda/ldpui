import { getLinkTarget, getSafeImageSrc } from "@/utils/commonHelper";
import { getPdfUrl } from "@/utils/getPdfUrl";
import { SIZE } from "@/utils/constants";
import Image from "next/image";
import Link from "next/link";
import { ContentfulLinkItem } from "@/types/dynamicForm.types";
import "@/styles/DynamicForm.css";

const LinkItem = ({ linkItem }: { linkItem: ContentfulLinkItem }) => {
	const linkFields = linkItem.fields;
	if (!linkFields) return null;

	const icons = linkFields.icons || [];
	const firstIcon = icons[0]?.fields?.icon;
	const secondIcon = icons[1]?.fields?.icon;
	const fileName = linkFields?.files?.fields?.file?.fileName;
	const fullUrl = getPdfUrl(fileName);

	return (
		<div key={linkItem.sys.id} className="d-flex align-items-center mb-0">
			<Link
				href={fullUrl}
				target={getLinkTarget()}
				className="d-flex align-items-center text-decoration-none mt-1"
			>
				{firstIcon?.fields?.file?.url && (
					<Image
						src={getSafeImageSrc(firstIcon.fields.file.url)}
						alt={firstIcon.fields.title || ""}
						width={SIZE.thirtySix}
						height={SIZE.thirtySix}
						className="me-2"
					/>
				)}

				{linkFields.title && <span className="card-link-text">{linkFields.title}</span>}

				{secondIcon?.fields?.file?.url && (
					<Image
						src={getSafeImageSrc(secondIcon.fields.file.url)}
						alt={secondIcon.fields.title || ""}
						width={SIZE.twenty}
						height={SIZE.twenty}
						className="ms-2"
					/>
				)}
			</Link>
		</div>
	);
};

export default LinkItem;
