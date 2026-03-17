import { UITexts } from "@/utils/constants";
import { NextRequest, NextResponse } from "next/server";

type AutocompletePrediction = {
	description?: string;
	place_id?: string;
};

type PlaceDetailsResult = {
	formatted_address?: string;
	geometry?: {
		location?: {
			lat?: number;
			lng?: number;
		};
	};
};

type GeocodeResult = {
	formatted_address?: string;
	geometry?: {
		location?: {
			lat?: number;
			lng?: number;
		};
	};
};

function missingKeyResponse() {
	return NextResponse.json({ error: "Google Maps API key is not configured." }, { status: 500 });
}

async function callGoogleMaps(url: URL, requestErrorMessage: string) {
	const response = await fetch(url.toString(), { cache: "no-store" });
	if (!response.ok) {
		return {
			error: NextResponse.json({ error: requestErrorMessage }, { status: response.status }),
			payload: null,
		};
	}

	return { error: null, payload: await response.json() };
}

async function handleAutocomplete(request: NextRequest, apiKey: string) {
	const input = request.nextUrl.searchParams.get("input")?.trim();
	if (!input) {
		return NextResponse.json({ error: UITexts.missingInput }, { status: 400 });
	}

	const url = new URL(UITexts.googleMapsUrl + "/autocomplete/json");
	url.searchParams.set("input", input);
	url.searchParams.set("types", "address");
	url.searchParams.set("key", apiKey);

	const { error, payload } = await callGoogleMaps(url, UITexts.failedToFetchSuggestions);
	if (error) return error;

	const data = payload as { predictions?: AutocompletePrediction[] };
	const suggestions = (data.predictions ?? [])
		.filter((item) => item.place_id && item.description)
		.map((item) => ({
			description: item.description as string,
			placeId: item.place_id as string,
		}));

	return NextResponse.json({ suggestions });
}

async function handleDetails(request: NextRequest, apiKey: string) {
	const placeId = request.nextUrl.searchParams.get("placeId")?.trim();
	if (!placeId) {
		return NextResponse.json({ error: UITexts.missingPlaceId }, { status: 400 });
	}

	const url = new URL(UITexts.googleMapsUrl + "/details/json");
	url.searchParams.set("place_id", placeId);
	url.searchParams.set("fields", "formatted_address,geometry/location");
	url.searchParams.set("key", apiKey);

	const { error, payload } = await callGoogleMaps(url, UITexts.failedToFetchPlaceDetails);
	if (error) return error;

	const data = payload as { result?: PlaceDetailsResult };
	const result = data.result;
	const lat = result?.geometry?.location?.lat;
	const lng = result?.geometry?.location?.lng;

	return NextResponse.json({
		formattedAddress: result?.formatted_address ?? "",
		location: typeof lat === "number" && typeof lng === "number" ? { lat, lng } : null,
	});
}

async function handleGeocode(request: NextRequest, apiKey: string) {
	const address = request.nextUrl.searchParams.get("address")?.trim();
	if (!address) {
		return NextResponse.json({ error: "address is required." }, { status: 400 });
	}

	const url = new URL(UITexts.googleMapsUrl + "/geocode/json");
	url.searchParams.set("address", address);
	url.searchParams.set("key", apiKey);

	const { error, payload } = await callGoogleMaps(url, UITexts.failedToGeocodeAddress);
	if (error) return error;

	const data = payload as { results?: GeocodeResult[] };
	const result = data.results?.[0];
	const lat = result?.geometry?.location?.lat;
	const lng = result?.geometry?.location?.lng;
	if (typeof lat !== "number" || typeof lng !== "number") {
		return NextResponse.json({ error: UITexts.noGeocodeResult }, { status: 404 });
	}

	return NextResponse.json({ lat, lng, address: result?.formatted_address ?? "" });
}

async function handleReverseGeocode(request: NextRequest, apiKey: string) {
	const latValue = request.nextUrl.searchParams.get("lat");
	const lngValue = request.nextUrl.searchParams.get("lng");
	const lat = Number(latValue);
	const lng = Number(lngValue);
	if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
		return NextResponse.json({ error: UITexts.invalidCoordinates }, { status: 400 });
	}

	const url = new URL(UITexts.googleMapsUrl + "/geocode/json");
	url.searchParams.set("latlng", `${lat},${lng}`);
	url.searchParams.set("key", apiKey);

	const { error, payload } = await callGoogleMaps(url, UITexts.failedToReverseGeocode);
	if (error) return error;

	const data = payload as { results?: GeocodeResult[] };
	const address = data.results?.[0]?.formatted_address;
	if (!address) {
		return NextResponse.json({ error: UITexts.noReverseGeocodeResult }, { status: 404 });
	}

	return NextResponse.json({ address });
}

const handlers: Record<string, (request: NextRequest, apiKey: string) => Promise<NextResponse>> = {
	autocomplete: handleAutocomplete,
	details: handleDetails,
	geocode: handleGeocode,
	"reverse-geocode": handleReverseGeocode,
};

export async function GET(request: NextRequest) {
	const apiKey = process.env["Google-Maps-Key"];
	if (!apiKey) return missingKeyResponse();

	const action = request.nextUrl.searchParams.get("action");
	if (!action) {
		return NextResponse.json({ error: UITexts.missingAction }, { status: 400 });
	}

	const handler = handlers[action];
	if (!handler) {
		return NextResponse.json({ error: UITexts.unsupportedAction }, { status: 400 });
	}

	return handler(request, apiKey);
}
