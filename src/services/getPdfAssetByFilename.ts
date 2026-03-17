import { getContentfulClient } from "@/lib/contentfulClient";
import { getSafeImageSrc } from "@/utils/commonHelper";

export async function getPdfAssetByFilename(filename: string) {
  const client = getContentfulClient();
  const assets = await client.getAssets({
    "fields.file.fileName": filename,
    limit: 1,
  });

  if (assets.items.length === 0) {
    return { error: "fileNotFound" };
  }

  const asset = assets.items[0];
  const fileDetails = asset?.fields?.file as { url?: string; contentType?: string } | undefined;

  if (!fileDetails?.url) {
    return { error: "assetInvalid" };
  }

  const assetUrl = getSafeImageSrc(fileDetails.url);

  const { contentType } = fileDetails;

  return contentType ? { assetUrl, contentType } : { assetUrl };
}
