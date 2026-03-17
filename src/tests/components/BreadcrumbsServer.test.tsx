import React from "react";
import { render, screen } from "@testing-library/react";
import BreadcrumbsServer from "@/components/breadcrumbs/BreadcrumbsServer";

jest.mock("@/components/breadcrumbs/Breadcrumbs", () => ({
  __esModule: true,
  default: ({ breadcrumbsData }: any) => (
    <div data-testid="breadcrumbs-component">
      {JSON.stringify(breadcrumbsData)}
    </div>
  ),
}));

const mockGetBreadcrumbs = jest.fn();
const mockConvert = jest.fn();
const mockGetLocaleFromCookies = jest.fn();

jest.mock("@/services/getBreadcrumbs", () => ({
  getBreadcrumbs: (...args: any[]) => mockGetBreadcrumbs(...args),
}));

jest.mock("@/utils/breadcrumbs/breadcrumbCMSHelper", () => ({
  convertContentfulToBreadcrumbs: (...args: any[]) => mockConvert(...args),
}));

jest.mock("@/lib/locale", () => ({
  getLocaleFromCookies: (...args: any[]) => mockGetLocaleFromCookies(...args),
}));

describe("BreadcrumbsServer", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("fetches locale and breadcrumbs, converts data, and passes it to Breadcrumbs", async () => {
    mockGetLocaleFromCookies.mockResolvedValue("en-US");
    const entry = { sys: { id: "entry-1" } };
    mockGetBreadcrumbs.mockResolvedValue(entry);
    const converted = [{ href: "/home", label: "Home" }];
    mockConvert.mockReturnValue(converted);

    const element = await BreadcrumbsServer();
    render(element as React.ReactElement);

    expect(mockGetLocaleFromCookies).toHaveBeenCalledTimes(1);
    expect(mockGetBreadcrumbs).toHaveBeenCalledWith("en-US");
    expect(mockConvert).toHaveBeenCalledWith(entry);

    const rendered = screen.getByTestId("breadcrumbs-component");
    expect(rendered.textContent).toContain("/home");
    expect(rendered.textContent).toContain("Home");
  });
});
