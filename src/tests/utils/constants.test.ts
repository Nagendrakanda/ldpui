import { UITexts, SIZE, BUTTON_VARIANTS, ARIA_LIVE } from "@/utils/constants";

describe("constants exports", () => {
  test("UITexts contains expected keys", () => {
    expect(UITexts.pageNotFoundStatus).toBe("Page not found");
    expect(UITexts.backToTop).toBe("Back to top");
    expect(UITexts.bannerHeading).toBe("banner-heading");
  });

  test("SIZE contains numeric and string entries", () => {
    expect(SIZE.medium).toBe("md");
    expect(typeof SIZE.ten).toBe("number");
    expect(SIZE.oneHundredAndTwenty).toBe(120);
  });

  test("BUTTON_VARIANTS and ARIA_LIVE values", () => {
    expect(BUTTON_VARIANTS.primary).toBe("primary");
    expect(ARIA_LIVE.polite).toBe("polite");
  });
});
