export const dynamic = "force-dynamic";
import { NextRequest, NextResponse } from "next/server";
import { getSecureDocumentSlugByPassword } from "@/services/getSecureDocumentBySlug";
import { logApiError } from "@/services/formSubmit.service";
import { decryptPayload, encryptPayload } from "@/utils/encryptionHelper";
import { clientSecret, UITexts } from "@/utils/constants";

async function getUpdatedSecureDocToken(
  currentToken: string | undefined,
  parentRoute: string,
): Promise<string> {
  const existingPaths = currentToken
    ? (await decryptPayload<string[]>(currentToken, clientSecret)) ?? []
    : [];

  const uniquePaths = new Set(existingPaths);
  uniquePaths.add(parentRoute);

  return encryptPayload(Array.from(uniquePaths), clientSecret);
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const encryptedPayload =
      typeof body?.payload === "string" ? body.payload : "";

    if (!encryptedPayload) {
      return NextResponse.json(
        { error: "Encrypted payload is required" },
        { status: 400 },
      );
    }

    const decryptedBody = await decryptPayload<{ password?: string }>(
      encryptedPayload,
      clientSecret,
    );
    const password =
      typeof decryptedBody?.password === "string"
        ? decryptedBody.password.trim()
        : "";

    if (!password) {
      return NextResponse.json(
        { error: "Password is required" },
        { status: 400 },
      );
    }

    const result = await getSecureDocumentSlugByPassword(password);

    if (!result?.parentRoute) {
      const encryptedResponse = await encryptPayload(result, clientSecret);
      return NextResponse.json({ response: encryptedResponse });
    }

    const encryptedResponse = await encryptPayload(result, clientSecret);
    const nextToken = await getUpdatedSecureDocToken(
      req.cookies.get(UITexts.secureDocToken)?.value,
      result.parentRoute,
    );

    const response = NextResponse.json({ response: encryptedResponse });
    response.headers.append(
      "Set-Cookie",
      `${UITexts.secureDocToken}=${nextToken}; Path=/; HttpOnly; Secure; SameSite=Strict`,
    );

    return response;
  } catch (error) {
    void logApiError(error, "Secure Documents API - POST");
    return NextResponse.json(
      { error: "Secure document lookup failed" },
      { status: 500 },
    );
  }
}