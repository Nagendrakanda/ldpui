import React from "react";
import { render, screen } from "@testing-library/react";
import FooterServer from "@/components/footer/FooterServer";

const mockGetLocaleFromCookies = jest.fn();
const mockGetFooter = jest.fn();

jest.mock("@/lib/locale", () => ({
  getLocaleFromCookies: (...args: any[]) => mockGetLocaleFromCookies(...args),
}));

jest.mock("@/services/getFooter", () => ({
  getFooter: (...args: any[]) => mockGetFooter(...args),
}));

jest.mock("@/components/footer/FooterClient", () => ({
  __esModule: true,
  default: ({ data }: any) => (
    <div data-testid="footer-client-mock">{JSON.stringify(data)}</div>
  ),
}));

describe("FooterServer", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("returns null when getFooter returns null", async () => {
    mockGetLocaleFromCookies.mockResolvedValue("en-US");
    mockGetFooter.mockResolvedValue(null);

    const element = await FooterServer();
    const { container } = render(element as any);
    expect(container.firstChild).toBeNull();
  });

  it("returns null when footerDataRaw has no fields", async () => {
    mockGetLocaleFromCookies.mockResolvedValue("en-US");
    mockGetFooter.mockResolvedValue({});

    const element = await FooterServer();
    const { container } = render(element as any);
    expect(container.firstChild).toBeNull();
  });

  it("renders FooterClient with footer data when available", async () => {
    mockGetLocaleFromCookies.mockResolvedValue("en-US");
    const footerDataRaw = {
      fields: {
        footerImg: { fields: { file: { url: "//logo.png" } } },
      },
    };
    mockGetFooter.mockResolvedValue(footerDataRaw);

    const element = await FooterServer();
    render(element as React.ReactElement);

    expect(mockGetLocaleFromCookies).toHaveBeenCalledTimes(1);
    expect(mockGetFooter).toHaveBeenCalledWith("en-US");

    const client = screen.getByTestId("footer-client-mock");
    expect(client.textContent).toContain("footerImg");
  });
});
