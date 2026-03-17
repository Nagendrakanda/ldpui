export const dynamic = "force-dynamic";
import { NextRequest, NextResponse } from "next/server";
import { getPdfAssetByFilename } from "@/services/getPdfAssetByFilename";
import { responseTexts, SAFE_FILENAME_REGEX, UITexts } from "@/utils/constants";
import { logApiError } from "@/services/formSubmit.service";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ filename: string }> },
) {
  const { filename } = await context.params;
  if (!SAFE_FILENAME_REGEX.test(filename)) {
    void logApiError(
      new Error("Invalid filename in documents route"),
      "GET /documents/[filename] - invalid filename",
      { filename },
    );

    return new NextResponse(UITexts.fileNotFound, { status: 404 });
  }
  try {
    const result = await getPdfAssetByFilename(filename);
    if (result.error === responseTexts.fileNotFound) {
      return new NextResponse(UITexts.fileNotFound, { status: 404 });
    }
    if (result.error === responseTexts.assetInvalid || !result.assetUrl) {
      return new NextResponse(UITexts.assetInvalid, { status: 404 });
    }

    const fileResponse = await fetch(result.assetUrl);

    if (!fileResponse.ok) {
      const isNotFound = fileResponse.status === 404;

      void logApiError(
        new Error(
          `Failed to fetch asset for ${filename}: ${fileResponse.status} ${fileResponse.statusText}`,
        ),
        "GET /documents/[filename] - asset fetch",
        { assetUrl: result.assetUrl, status: fileResponse.status },
      );

      return new NextResponse(
        isNotFound ? UITexts.fileNotFound : UITexts.internalServerError,
        { status: isNotFound ? 404 : 500 },
      );
    }

    const contentType =
      result.contentType ||
      fileResponse.headers.get("content-type") ||
      "application/octet-stream";
    const lowerFileName = filename.toLowerCase();
    const isInlinePdf =
      contentType.includes("pdf") || lowerFileName.endsWith(".pdf");
    const contentDispositionType = isInlinePdf ? "inline" : "attachment";

    return new NextResponse(fileResponse.body, {
      headers: {
        "Content-Type": contentType,
        "Content-Disposition": `${contentDispositionType}; filename="${filename}"`,
        "Cache-Control": "no-store, no-cache, must-revalidate, max-age=0",
        Pragma: "no-cache",
        Expires: "0",
      },
    });
  } catch (error) {
    void logApiError(error, "GET /documents/[filename]", { result: error });
    return new NextResponse(UITexts.internalServerError, { status: 500 });
  }
}
