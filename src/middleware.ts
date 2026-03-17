import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

const ALLOWED_DOT_PREFIX = ".well-known";

function isBlockedDotPath(pathname: string) {
	const decodedPath = decodeURIComponent(pathname);

	if (decodedPath === `/${ALLOWED_DOT_PREFIX}` || decodedPath.startsWith(`/${ALLOWED_DOT_PREFIX}/`)) {
		return false;
	}

	return decodedPath.split("/").some((segment) => segment.startsWith(".") && segment.length > 1);
}

export function middleware(request: NextRequest) {
	const { pathname } = request.nextUrl;

	if (isBlockedDotPath(pathname)) {
		return new NextResponse("Not Found", { status: 404 });
	}

	return NextResponse.next();
}

export const config = {
	matcher: ["/:path*"],
};
