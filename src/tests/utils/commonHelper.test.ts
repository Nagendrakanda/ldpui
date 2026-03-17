import {
  getColSize,
  getTodayDate,
  toSnakeCase,
  isFormValid,
  getPageSlug,
  formatDate,
  getSafeImageSrc,
  getLinkTargetProps,
  openInNewTabLink,
  getLinkTarget,
  getLinkTargetExternal,
  BREAKPOINTS,
  BackgroundClassMap,
  getHeaderTextClass,
  getIconSize,
  mapFooterEntry,
  scrollToTop,
  isExternalLink,
  allowedVariants,
  getBgImage,
  isInternalUrl,
  isPdfUrl,
  generateFieldKey,
} from "@/utils/commonHelper";

describe("commonHelper utilities", () => {
  beforeAll(() => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date("2024-02-03T12:00:00Z"));
  });

  afterAll(() => {
    jest.useRealTimers();
  });

  test("getColSize returns correct classes", () => {
    expect(getColSize("Full Width")).toBe("col-12");
    expect(getColSize("Half Width")).toBe("col-lg-6");
    expect(getColSize("One Third Width")).toBe("col-lg-4");
    expect(getColSize("unknown")).toBe("col-12");
  });

  test("getTodayDate returns formatted date", () => {
    expect(getTodayDate()).toBe("02/03/2024");
  });

  test("toSnakeCase transforms labels", () => {
    expect(toSnakeCase(" Hello World! ")).toBe("hello_world");
    expect(toSnakeCase("A--B__C")).toBe("a_b_c");
  });

  test("isFormValid validates required fields", () => {
    const formSection: any = {
      forms: [
        { fields: { label: "First Name", required: true } },
        { fields: { label: "Age", required: false } },
      ],
    };

    const formData: Record<string, string> = { first_name: "Alice" };
    const formErrors: Record<string, string> = {};
    expect(isFormValid(formSection, formData, formErrors)).toBe(true);

    const badData: Record<string, string> = { first_name: "   " };
    expect(isFormValid(formSection, badData, formErrors)).toBe(false);

    const errData = { first_name: "Bob" };
    const errors = { first_name: "required" };
    expect(isFormValid(formSection, errData, errors)).toBe(false);
  });

  test("getPageSlug handles arrays and strings", () => {
    expect(getPageSlug("single")).toBe("single");
    expect(getPageSlug(["a"])).toBe("a");
    expect(getPageSlug(["a", "a"])).toBe("a");
    expect(getPageSlug(["first", "last"])).toBe("first-last");
  });

  test("formatDate handles invalid and valid input", () => {
    expect(formatDate()).toBe("");
    expect(formatDate("not-a-date")).toBe("");
    expect(formatDate("2024-02-03")).toBe("02/03/2024");
    expect(formatDate(new Date("2024-02-03"))).toBe("02/03/2024");
  });

  test("getSafeImageSrc and getLinkTargetProps", () => {
    expect(getSafeImageSrc()).toBe("");
    expect(getSafeImageSrc("//img.com/a.png")).toBe("https://img.com/a.png");
    expect(getSafeImageSrc("https://x")).toBe("https://x");

    expect(getLinkTargetProps(true)).toEqual({
      target: "_self",
      rel: undefined,
    });
    expect(getLinkTargetProps(false)).toEqual({
      target: "_blank",
      rel: "noopener noreferrer",
    });
  });

  test("openInNewTabLink calls window.open when link provided", () => {
    const spy = jest
      .spyOn(globalThis, "open")
      .mockImplementation(() => null as any);
    openInNewTabLink("https://example.com");
    expect(spy).toHaveBeenCalledWith(
      "https://example.com",
      "_blank",
      "noopener,noreferrer",
    );
    openInNewTabLink();
    spy.mockRestore();
  });

  test("getLinkTarget helpers", () => {
    expect(getLinkTarget(true)).toBe("_self");
    expect(getLinkTarget(false)).toBe("_blank");
    expect(getLinkTargetExternal(true)).toBe("_blank");
    expect(getLinkTargetExternal(false)).toBe("_self");
  });

  test("BREAKPOINTS and BackgroundClassMap and header text class", () => {
    expect(BREAKPOINTS.md).toBe(768);
    expect(BREAKPOINTS.ml).toBe(992);
    expect(BREAKPOINTS.lg).toBe(1025);
    expect(BackgroundClassMap.white).toBe("bg-white");
    expect(getHeaderTextClass("foundation-blue")).toBe("text-primary");
    expect(getHeaderTextClass("white")).toBe("text-white");
    expect(getHeaderTextClass("other")).toBe("text-body");
  });

  test("getIconSize chooses mobile/desktop dimensions", () => {
    const theme = {
      width: "40",
      height: "40",
      mobileWidth: "20",
      mobileHeight: "20",
    };
    expect(getIconSize(theme as any, false)).toEqual({
      width: "40",
      height: "40",
    });
    expect(getIconSize(theme as any, true)).toEqual({
      width: "20",
      height: "20",
    });
  });

  test("mapFooterEntry copies fields", () => {
    const entry: any = {
      fields: {
        footerImg: "i",
        footerSectionLinks: [],
        footerBottomLinks: [],
        footerSmLink: [],
        footerCpSection: [],
        actions: [],
      },
    };
    expect(mapFooterEntry(entry)).toEqual({ fields: entry.fields });
  });

  test("scrollToTop calls document scroll handlers", () => {
    const rootScrollSpy = jest.fn();
    const bodyScrollSpy = jest.fn();
    Object.defineProperty(document.documentElement, "scrollTo", {
      value: rootScrollSpy,
      configurable: true,
    });
    Object.defineProperty(document.body, "scrollTo", {
      value: bodyScrollSpy,
      configurable: true,
    });

    scrollToTop();
    expect(rootScrollSpy).toHaveBeenCalledWith({
      top: 0,
      behavior: "smooth",
    });
    expect(bodyScrollSpy).toHaveBeenCalledWith({
      top: 0,
      behavior: "smooth",
    });
  });

  test("isExternalLink and allowedVariants and getBgImage", () => {
    expect(isExternalLink()).toBe(false);
    expect(isExternalLink("https://x")).toBe(true);
    expect(isExternalLink("sftp://x")).toBe(false);
    expect(allowedVariants).toContain("primary");
    expect(getBgImage("img")).toBe("url(img)");
    expect(getBgImage()).toBe("none");
  });

  test("isInternalUrl behaviors", () => {
    expect(isInternalUrl()).toBe(false);
    expect(isInternalUrl("/about")).toBe(true);

    // simulate server-side (no window)
    const origWindow = (globalThis as any).window;
    // @ts-ignore
    delete (globalThis as any).window;
    expect(isInternalUrl("http://localhost/page")).toBe(true);
    (globalThis as any).window = origWindow;

    // when same origin
    const origOrigin = globalThis.location.origin;
    Object.defineProperty(globalThis, "location", {
      value: { origin: "http://localhost" },
      configurable: true,
    });
    expect(isInternalUrl("http://localhost/hello")).toBe(true);
    expect(isInternalUrl("https://example.com/")).toBe(false);
    Object.defineProperty(globalThis, "location", {
      value: { origin: origOrigin },
    });
  });

  test("isPdfUrl and generateFieldKey", () => {
    expect(isPdfUrl()).toBe(false);
    expect(isPdfUrl("https://x/file.PDF")).toBe(true);
    expect(generateFieldKey("My Label!")).toBe("my-label-");
  });
});
