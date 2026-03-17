"use client";

import { useEffect, useRef, useState } from "react";
import ExternalLinkModal from "@/components/ExternalLinkModal";
import { isAllowedExternalHost, isExternalWebsiteLink } from "@/utils/linkUtils";

const ExternalLinkInterceptor = () => {
	const [pendingHref, setPendingHref] = useState<string | null>(null);
	const lastTargetRef = useRef<HTMLElement | null>(null);

	useEffect(() => {
		const handleClick = (e: MouseEvent) => {
			// Respect browser/open-in-new-tab semantics for modified/non-left clicks.
			if (
				e.defaultPrevented ||
				e.button !== 0 ||
				e.metaKey ||
				e.ctrlKey ||
				e.shiftKey ||
				e.altKey
			) {
				return;
			}

			const target = e.target;
			if (!(target instanceof HTMLElement)) return;

			// Find nearest <a>
			const anchor = target.closest("a");
			if (!(anchor instanceof HTMLAnchorElement)) return;

			const href = anchor.dataset.href ?? anchor.getAttribute("href");
			if (!href) return;
			if (href.startsWith("#")) return;

			const forceIntercept = anchor.dataset.externalIntercept === "true";

			if (isAllowedExternalHost(href)) return;

			if (forceIntercept || isExternalWebsiteLink(href)) {
				e.preventDefault();
				e.stopPropagation();

				lastTargetRef.current = anchor;
				setPendingHref(href);
			}
		};

		document.addEventListener("click", handleClick, true);

		return () => {
			document.removeEventListener("click", handleClick, true);
		};
	}, []);

	const handleCancel = () => {
		setPendingHref(null);
		lastTargetRef.current?.focus();
	};

	const handleContinue = () => {
		if (pendingHref) {
			window.open(pendingHref, "_blank", "noopener,noreferrer");
		}
		setPendingHref(null);
	};

	return <>{pendingHref && <ExternalLinkModal onCancel={handleCancel} onContinue={handleContinue} />}</>;
};

export default ExternalLinkInterceptor;
