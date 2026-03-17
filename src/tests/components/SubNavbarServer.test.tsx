import React from "react";
import { render, screen } from "@testing-library/react";
jest.mock("@/components/sub-navbar/SubNavbarClient", () => (props: any) => {
  return <div data-testid="subnav-client">{JSON.stringify(props)}</div>;
});
jest.mock("@/components/breadcrumbs/BreadcrumbsServer", () => () => (
  <div data-testid="breadcrumbs" />
));
jest.mock("@/components/Banner", () => (props: any) => (
  <div data-testid="banner">{JSON.stringify(props)}</div>
));

jest.mock("@/utils/subNavConfig", () => ({
  getSubNavConfig: jest.fn().mockResolvedValue({ test: { items: [] } }),
}));
import SubNavbar from "@/components/sub-navbar/SubNavbarServer";

describe("SubNavbar Server", () => {
  afterEach(() => {
    jest.clearAllMocks();
  });

  it("calls getSubNavConfig and renders client, banner and breadcrumbs when bannerImage provided", async () => {
    const bannerImage = {
      fields: { file: { url: "//images.example.com/banner.jpg" } },
    };
    const element = await SubNavbar({ bannerImage } as any);
    render(element as any);

    expect(screen.getByTestId("subnav-client")).toBeInTheDocument();
    expect(screen.getByTestId("banner")).toBeInTheDocument();
    expect(screen.getByTestId("breadcrumbs")).toBeInTheDocument();
  });

  it("renders client and breadcrumbs and no banner when bannerImage is undefined", async () => {
    const element = await SubNavbar({ bannerImage: undefined } as any);
    render(element as any);

    expect(screen.getByTestId("subnav-client")).toBeInTheDocument();
    expect(screen.queryByTestId("banner")).toBeNull();
    expect(screen.getByTestId("breadcrumbs")).toBeInTheDocument();
  });
});
