"use server";

import { cookies } from "next/headers";
import { UITexts } from "@/utils/constants";

export async function setLocaleAction(locale: string) {
	const cookieStore = await cookies();

	cookieStore.set(UITexts.Locale, locale, {
		path: "/",
		maxAge: 60 * 60 * 24 * 365,
	});
}

export async function getLocaleFromCookies(): Promise<string> {
	const cookieStore = await cookies();
	const raw = cookieStore.get(UITexts.Locale)?.value ?? "en-US";
	return raw;
}
