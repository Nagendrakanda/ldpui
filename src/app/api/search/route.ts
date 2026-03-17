export const dynamic = "force-dynamic";
import { NextRequest, NextResponse } from "next/server";
import { logApiError } from "@/services/formSubmit.service";
import { getSearch } from "@/services/getSearch";



export async function GET(req: NextRequest) {
	try {
		const { searchParams } = new URL(req.url);
		const keyword = searchParams.get("q")?.trim() || "";

		if (!keyword) {
			return NextResponse.json([]);
		}
		const results = await getSearch(keyword);
		return NextResponse.json(results);
	} catch (error) {
		void logApiError(error, "Search API - GET");
		return NextResponse.json(
			{ error: "Search request failed" },
			{ status: 500 },
		);
	}
}


