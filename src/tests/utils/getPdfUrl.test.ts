import { getPdfUrl } from "@/utils/getPdfUrl";

describe("getPdfUrl", () => {
  it("returns empty string when fileName is missing", () => {
    expect(getPdfUrl()).toBe("");
    expect(getPdfUrl("")).toBe("");
  });

  it("returns the resources path for a file name", () => {
    expect(getPdfUrl("sample.pdf")).toBe("/resources/documents/sample.pdf");
  });
});
