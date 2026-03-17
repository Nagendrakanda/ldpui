import { draftMode } from "next/headers";
import "../styles/PreviewBanner.css";
import { UITexts } from "@/utils/constants";
import Link from "next/link";

export default async function PreviewBanner() {
	const { isEnabled } = await draftMode();

	if (!isEnabled) return null;

	return (
		<div className="preview-banner">
			{UITexts.previewMode}
			<Link href="/api/exit-preview" className="preview-banner__link">
				{UITexts.exitPreview}
			</Link>
		</div>
	);
}
