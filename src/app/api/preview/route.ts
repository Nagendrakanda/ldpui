export const dynamic = "force-dynamic";
import { NextRequest, NextResponse } from "next/server";
import { draftMode } from "next/headers";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const secret = searchParams.get("secret");
  const slug = searchParams.get("slug");
  const type = searchParams.get("type");  
  if (
    secret !== process.env.CONTENTFUL_PREVIEW_SECRET ||
    !slug?.startsWith("/")
  ) {
    return NextResponse.json(
      { message: "Invalid preview request" },
      { status: 401 },
    );
  }

  const draft = await draftMode();
  draft.enable();
  const baseUrl = process.env.PREVIEW_SITE_URL!;
  if (type === "companyNews") {
    return NextResponse.redirect(
      new URL(`/about-us/company-news?news=${slug.replace("/", "")}`, baseUrl),
    );
  }

  return NextResponse.redirect(new URL(slug, baseUrl));
}
