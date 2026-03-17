import React from "react";
import { render, screen } from "@testing-library/react";
import NavbarServer from "@/components/navbar/NavbarServer";

jest.mock("@/services/getHeader", () => ({
  getHeader: jest.fn(),
}));

jest.mock("@/utils/subNavConfig", () => ({
  getSubNavConfig: jest.fn(),
}));

jest.mock("@/lib/locale", () => ({
  __esModule: true,
  getLocaleFromCookies: jest.fn(),
}));

jest.mock("@/components/navbar/NavbarClient", () =>
  jest.fn(() => <div data-testid="navbar-client" />),
);

const { getHeader } = jest.requireMock("@/services/getHeader");
const { getSubNavConfig } = jest.requireMock("@/utils/subNavConfig");
const { getLocaleFromCookies } = jest.requireMock("@/lib/locale");
const MockNavbarClient = jest.requireMock("@/components/navbar/NavbarClient");

describe("NavbarServer", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (getLocaleFromCookies as jest.Mock).mockResolvedValue("en-US");
  });

  test("returns null when desktopNavData has no fields", async () => {
    (getHeader as jest.Mock).mockResolvedValue({});
    (getSubNavConfig as jest.Mock).mockResolvedValue({});

    const jsx = await NavbarServer();
    const { container } = render(jsx as React.ReactElement | null);

    expect(container.firstChild).toBeNull();
    expect(getHeader).toHaveBeenCalledWith("en-US");
  });

  test("returns null when MobileNavData is missing", async () => {
    (getHeader as jest.Mock).mockResolvedValue({
      fields: { headerImg: [] },
    });
    (getSubNavConfig as jest.Mock).mockResolvedValue(null);

    const jsx = await NavbarServer();
    const { container } = render(jsx as React.ReactElement | null);

    expect(container.firstChild).toBeNull();
    expect(getHeader).toHaveBeenCalledWith("en-US");
    expect(getSubNavConfig).toHaveBeenCalledWith("en-US");
  });

  test("renders NavbarClient with navData and locale when data is available", async () => {
    const desktopNavDataRaw = {
      fields: {
        headerImg: [],
        headerLinks: [],
        mobileHeaderLinks: [],
        headerForm: [],
        headerLanguages: [],
        loginLinks: [],
        headerButton: [],
      },
    };

    const mobileNavConfig = {
      memberNavigation: { title: "Members", items: [] },
      providerNavigation: { title: "Providers", items: [] },
      brokerNavigation: { title: "Brokers", items: [] },
      aboutUsNavigation: { title: "About", items: [] },
    };

    (getHeader as jest.Mock).mockResolvedValue(desktopNavDataRaw);
    (getSubNavConfig as jest.Mock).mockResolvedValue(mobileNavConfig);

    const jsx = await NavbarServer();
    const { container } = render(jsx as React.ReactElement);

    expect(screen.getByTestId("navbar-client")).toBeInTheDocument();

    expect(MockNavbarClient).toHaveBeenCalledWith(
      expect.objectContaining({
        navData: {
          desktopNavData: expect.any(Object),
          MobileNavData: mobileNavConfig,
        },
        locale: "en-US",
      }),
      undefined,
    );

    expect(container.querySelector("header")).not.toBeNull();
  });
});
