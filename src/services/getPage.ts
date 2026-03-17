import { LANGUAGE_TO_LOCALE } from "@/utils/constants";
import { logApiError } from "@/services/formSubmit.service";
import { resolveContentfulClient } from "@/lib/contentfulResolver";

export async function getPage(slug: string, locale: string = LANGUAGE_TO_LOCALE.English, preview = false) {
	try {
		const client = await resolveContentfulClient();
		const entries = await client?.getEntries({
			content_type: "page",
			include: 10,
			limit: 1,
			locale,
			"fields.slug": slug,
		});

		return entries?.items[0] ?? null;
	} catch (error) {
		void logApiError(error, "getPage", { slug, locale });
		return null;
	}
}

export async function getBacktoTop(locale: string = "en-US") {
	try {
		const client = await resolveContentfulClient();
		const entries = await client?.getEntries({
			content_type: "button",
			include: 5,
			limit: 1,
			locale,
			"fields.slug": "back-to-top-button",
		});

		return entries?.items[0] ?? null;
	} catch (error) {
		void logApiError(error, "getBacktoTop", { error });
		return null;
	}
}
