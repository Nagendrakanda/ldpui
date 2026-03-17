import { draftMode } from "next/headers";
import { getContentfulClient } from "./contentfulClient";

export async function resolveContentfulClient() {
  const { isEnabled } = await draftMode();
  return getContentfulClient(isEnabled);
}
