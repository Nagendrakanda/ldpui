import { AllowedExternalLinkDomain, AllowedExternalLinkHosts } from "@/utils/constants";

const ASSET_EXTENSIONS = new Set([
	"pdf",
	"doc",
	"docx",
	"xls",
	"xlsx",
	"ppt",
	"pptx",
	"zip",
	"jpg",
	"jpeg",
	"png",
	"svg",
	"webp",
]);

const normalizeUrl = (url: string) => {
	const hasScheme = /^[a-zA-Z][a-zA-Z\d+\-.]*:/.test(url);
	if (hasScheme) return url;
	if (url.startsWith("//")) return `https:${url}`;
	if (!url.startsWith("/") && /\.[a-z]{2,}/i.test(url)) return `https://${url}`;
	return url;
};

export const toAbsoluteUrl = (url: string) => {
	try {
		const base = globalThis.location?.origin ?? "http://localhost";
		return new URL(normalizeUrl(url), base).href;
	} catch {
		return url;
	}
};

export const isAssetLink = (url: string) => {
	try {
		const base = globalThis.location?.origin ?? "http://localhost";
		const clean = new URL(normalizeUrl(url), base).pathname;
		const ext = clean.split(".").pop()?.toLowerCase() || "";
		return ASSET_EXTENSIONS.has(ext);
	} catch {
		return false;
	}
};

export const isExternalWebsiteLink = (url: string) => {
	try {
		const base = globalThis.location?.origin ?? "http://localhost";
		const link = new URL(normalizeUrl(url), base);

		const isHttp = link.protocol === "http:" || link.protocol === "https:";
		if (!isHttp) return false;

		const currentHost = globalThis.location?.hostname ?? new URL(base).hostname;

		const isSameHost = link.hostname === currentHost;

		const host = link.hostname.toLowerCase();
		const isAllowedDomain =
			host === AllowedExternalLinkDomain ||
			host.endsWith(`.${AllowedExternalLinkDomain}`);
		const isAllowedHost = AllowedExternalLinkHosts.has(host);

		if (isSameHost || isAllowedDomain || isAllowedHost) return false;

		if (isAssetLink(url)) return false;

		return true;
	} catch {
		return false;
	}
};

export const isAllowedExternalHost = (url: string) => {
	try {
		const base = globalThis.location?.origin ?? "http://localhost";
		const link = new URL(normalizeUrl(url), base);
		const host = link.hostname.toLowerCase();
		return AllowedExternalLinkHosts.has(host);
	} catch {
		return false;
	}
};
