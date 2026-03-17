"use client";

import type { BackToTopFields } from "@/types/footerInterface";
import { getSafeImageSrc, scrollToTop } from "@/utils/commonHelper";
import { SIZE, UITexts } from "@/utils/constants";
import Image from "next/image";

const BackToTopSection: React.FC<BackToTopFields> = ({ title, iconUrl }) => {
	const imageSrc = getSafeImageSrc(iconUrl);
	return (
		<div>
			<button
				type="button"
				onClick={scrollToTop}
				className="btn p-0 d-inline-flex align-items-center text-white border-0 back-to-top-btn"
				aria-label={UITexts.backToTop}
			>
				{imageSrc && (
					<Image
						src={imageSrc}
						alt={title || UITexts.backToTopIconAlt}
						width={SIZE.fourtyFour}
						height={SIZE.fourtyFour}
						className="me-2"
					/>
				)}
				<span className="text-wrap">{title || UITexts.backToTop}</span>
			</button>
		</div>
	);
};

export default BackToTopSection;
