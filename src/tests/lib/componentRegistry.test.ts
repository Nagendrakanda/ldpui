import { jest } from "@jest/globals";

jest.mock("@/services/formSubmit.service", () => ({
  logApiError: jest.fn(),
}));

describe("componentRegistry resolveSectionComponent", () => {
  beforeEach(() => {
    jest.resetModules();
    jest.clearAllMocks();
  });

  test("returns null when layoutKey is falsy", async () => {
    const { resolveSectionComponent } = require("@/lib/componentRegistry");
    const res = await resolveSectionComponent(undefined);
    expect(res).toBeNull();
  });

  test("logs error and returns null when no loader exists for key", async () => {
    const { resolveSectionComponent } = require("@/lib/componentRegistry");
    const { logApiError } = require("@/services/formSubmit.service");

    const res = await resolveSectionComponent("no-such-layout");
    expect(res).toBeNull();

    expect(logApiError).toHaveBeenCalled();
    const firstCallArgs = (logApiError as jest.Mock).mock.calls[0];
    const errorArg = firstCallArgs[0] as Error;
    expect(errorArg.message).toMatch(
      /No component found for layout: no-such-layout/,
    );
  });

  test("loads module and returns its default export when present", async () => {
    // mock the target module used by one registry key
    jest.mock("@/layouts/common/ContentLayout", () => ({
      __esModule: true,
      default: () => "OK",
    }));

    const { resolveSectionComponent } = require("@/lib/componentRegistry");
    const { LAYOUT_NAMES } = require("@/utils/constants");

    const comp = await resolveSectionComponent(
      LAYOUT_NAMES.STANDARD_CONTENT_SECTION,
    );
    expect(typeof comp === "function" || comp === "OK").toBeTruthy();
  });

  test("loads all registry entries (mocked) to exercise loader definitions", async () => {
    jest.resetModules();
    // list of module paths from the registry
    const modules = [
      "@/layouts/common/DynamicForm",
      "@/layouts/common/SplitContentLayout",
      "@/layouts/provider/RenderActionButton",
      "@/layouts/provider/SecureDoc",
      "@/layouts/member/PartnerSitesLayout",
      "@/layouts/common/FaqLayout",
      "@/layouts/member/DocumentsByLanguageLayout",
      "@/layouts/common/ContentLayout",
      "@/layouts/broker/FormWithContentLayout",
      "@/layouts/home/Banner",
      "@/layouts/common/DynamicCardsWithImageLayout",
      "@/layouts/about-us/ContentWithBackground",
      "@/layouts/home/SearchLayout",
      "@/layouts/home/LatestNews",
      "@/layouts/home/Teledentistry",
      "@/layouts/home/DownloadApp",
      "@/layouts/common/Certificates",
      "@/layouts/SurveyLayout",
      "@/layouts/about-us/SingleColumnSectionedLayout",
      "@/layouts/member/DropdownFormWithContent",
      "@/layouts/member/DownloadLayout",
      "@/layouts/common/AccordiansLayout",
      "@/layouts/common/ContentWithActionCards",
      "@/layouts/common/AccordiansAndCardsLayout",
      "@/layouts/provider/VideoLayout",
      "@/layouts/provider/BrushRibbonLayout",
      "@/layouts/provider/NewsLetter",
      "@/layouts/provider/ComplianceSteps",
      "@/layouts/provider/TrainingSurvey",
      "@/layouts/provider/BackgroundImageCard",
      "@/layouts/member/SurveyLayoutWithoutStepper",
      "@/layouts/member/CardsWithIconsSection",
      "@/layouts/member/CardsSection",
      "@/layouts/member/ContentWithImageSection",
      "@/components/NewslettersServer",
      "@/layouts/common/SitemapLayout",
      "@/layouts/common/Careers",
    ];

    // mock all modules to export a simple default value
    const fs = require("node:fs");
    const path = require("node:path");
    modules.forEach((m) => {
      // Convert @/layouts/SurveyLayout to absolute path
      const relPath = m.replace(/^@\//, "");
      const absPath = path.join(__dirname, "../../", relPath);
      if (
        fs.existsSync(absPath + ".tsx") ||
        fs.existsSync(absPath + ".ts") ||
        fs.existsSync(absPath + "/index.tsx") ||
        fs.existsSync(absPath + "/index.ts")
      ) {
        jest.mock(m, () => ({
          __esModule: true,
          default: () => `MOCK:${m}`,
        }));
      }
    });

    const { resolveSectionComponent } = require("@/lib/componentRegistry");
    const { LAYOUT_NAMES } = require("@/utils/constants");

    // all layout keys currently mapped in the registry
    const keys = Object.values(LAYOUT_NAMES);

    for (const k of keys) {
      const res = await resolveSectionComponent(k);
      // should return the mocked default or a function
      expect(res !== null).toBeTruthy();
    }
  });
});
