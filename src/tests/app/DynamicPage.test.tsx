import React from "react";
import { render, screen } from "@testing-library/react";
import { INLINES } from "@contentful/rich-text-types";
import DynamicPage, { generateMetadata } from "@/app/[[...slug]]/page";
import { UITexts, METADATA } from "@/utils/constants";

jest.mock("next/image", () => ({
  __esModule: true,
  default: (props: any) => {
    const { fill, ...rest } = props;
    return <img {...rest} alt={props.alt ?? ""} />;
  },
}));

jest.mock("@/components/navbar/NavbarClient", () => ({
  __esModule: true,
  default: () => <div data-testid="navbar" />,
}));

jest.mock("@/components/footer/FooterClient", () => ({
  __esModule: true,
  default: () => <div data-testid="footer" />,
}));

jest.mock("@/components/Banner", () => ({
  __esModule: true,
  default: () => <div data-testid="banner" />,
}));

jest.mock("@/components/breadcrumbs/Breadcrumbs", () => ({
  __esModule: true,
  default: () => <div data-testid="breadcrumbs" />,
}));

jest.mock("@/components/sub-navbar/SubNavbarClient", () => ({
  __esModule: true,
  default: () => <div data-testid="subnav" />,
}));

jest.mock("@/layouts/partner-site/MemberTransfer", () => ({
  __esModule: true,
  default: () => <div data-testid="member-transfer" />,
}));

jest.mock("@/components/common/PageNotFound", () => ({
  __esModule: true,
  default: () => <div data-testid="page-not-found" />,
}));

jest.mock("@/services/getPage", () => ({
  getPage: jest.fn(),
}));

jest.mock("@/lib/locale", () => ({
  getLocaleFromCookies: jest.fn().mockResolvedValue("en-US"),
}));

jest.mock("@/lib/componentRegistry", () => ({
  resolveSectionComponent: jest.fn(),
}));

jest.mock("@/services/formSubmit.service", () => ({
  logApiError: jest.fn(),
}));

jest.mock("next/headers", () => ({
  cookies: jest.fn(),
  draftMode: jest.fn(),
}));

jest.mock("next/navigation", () => ({
  redirect: jest.fn(),
}));

jest.mock("@/utils/encryptionHelper", () => ({
  decryptPayload: jest.fn(),
}));

jest.mock("@contentful/rich-text-react-renderer", () => ({
  documentToReactComponents: (value: any, options?: any) => {
    if (value?.__testEmbedded && options?.renderNode?.[INLINES.EMBEDDED_ENTRY]) {
      return options.renderNode[INLINES.EMBEDDED_ENTRY]({
        data: {
          target: {
            fields: {
              icon: { fields: { file: { url: "//icon.png" } } },
            },
          },
        },
      });
    }
    return <span data-testid="richtext">rt</span>;
  },
}));

const { getPage } = jest.requireMock("@/services/getPage");
const { resolveSectionComponent } = jest.requireMock("@/lib/componentRegistry");
const { logApiError } = jest.requireMock("@/services/formSubmit.service");
const { cookies, draftMode } = jest.requireMock("next/headers");
const { redirect } = jest.requireMock("next/navigation");
const { decryptPayload } = jest.requireMock("@/utils/encryptionHelper");

const makePageData = (overrides: any = {}) => ({
  fields: {
    title: "Page Title",
    subTitle: { __testEmbedded: true },
    bannerImage: { fields: { file: { url: "//banner.png" } } },
    bannerLogo: { fields: { file: { url: "//logo.png" } } },
    bannerTitle: "Banner Title",
    bannerOverlayColor: "#fff",
    sections: [],
    header: [{ fields: { title: "Header" } }],
    footer: [{ fields: { title: "Footer" } }],
    subHeader: [{ fields: { title: "Sub Header" } }],
    breadCrumb: [{ fields: { title: "Bread" } }],
    ...overrides,
  },
});

describe("DynamicPage and generateMetadata", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (draftMode as jest.Mock).mockResolvedValue({ isEnabled: false });
  });

  it("generateMetadata returns page metadata when getPage succeeds", async () => {
    (getPage as jest.Mock).mockResolvedValue({
      fields: {
        metaTitle: "Meta Title",
        metaDescription: "Meta Description",
        metaKeywords: "Meta Keywords",
      },
    });

    const metadata = await generateMetadata({
      params: Promise.resolve({ slug: ["about-us"] }),
    } as any);

    expect(metadata).toEqual({
      title: "Meta Title",
      description: "Meta Description",
      keywords: "Meta Keywords",
    });
  });

  it("generateMetadata returns error metadata when getPage fails", async () => {
    (getPage as jest.Mock).mockRejectedValue(new Error("fail"));

    const metadata = await generateMetadata({
      params: Promise.resolve({ slug: ["missing"] }),
    } as any);

    expect(logApiError).toHaveBeenCalled();
    expect(metadata).toEqual({
      title: METADATA.errorTitle,
      description: METADATA.errorDescription,
      icons: METADATA.errorIcon,
    });
  });

  it("returns PageNotFound when secure page has no persona", async () => {
    (getPage as jest.Mock).mockResolvedValue(
      makePageData({ isSecured: true }),
    );

    const result = await DynamicPage({
      params: Promise.resolve({ slug: [] }),
    } as any);

    render(result as React.ReactElement);
    expect(screen.getByTestId("page-not-found")).toBeInTheDocument();
  });

  it("redirects to secure root when token is missing", async () => {
    (getPage as jest.Mock).mockResolvedValue(
      makePageData({ isSecured: true }),
    );
    (cookies as jest.Mock).mockResolvedValue({
      get: () => undefined,
    });
    (redirect as jest.Mock).mockImplementation(() => {
      throw new Error("redirect");
    });

    await expect(
      DynamicPage({
        params: Promise.resolve({
          slug: ["member", "secure-documents", "foo"],
        }),
      } as any),
    ).rejects.toThrow("redirect");

    expect(redirect).toHaveBeenCalledWith("/member/secure-documents");
  });

  it("renders sections and logs errors for missing or failing layouts when authorized", async () => {
    (getPage as jest.Mock).mockResolvedValue(
      makePageData({
        isSecured: true,
        sections: [
          { fields: { layout: "valid" } },
          { fields: { layout: "missing" } },
          { fields: { layout: "throws" } },
        ],
      }),
    );
    (cookies as jest.Mock).mockResolvedValue({
      get: () => ({ value: "token" }),
    });
    (decryptPayload as jest.Mock).mockResolvedValue([
      "member/secure-documents/foo",
    ]);

    (resolveSectionComponent as jest.Mock).mockImplementation(
      async (layout: string) => {
        if (layout === "missing") return null;
        if (layout === "throws") throw new Error("boom");
        return ({ data }: any) => (
          <div data-testid={`section-${layout}`}>{data?.layout}</div>
        );
      },
    );

    const result = await DynamicPage({
      params: Promise.resolve({
        slug: ["member", "secure-documents", "foo"],
      }),
    } as any);

    render(result as React.ReactElement);

    expect(screen.getByTestId("section-valid")).toBeInTheDocument();
    expect(logApiError).toHaveBeenCalled();
  });
});
