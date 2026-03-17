import React from "react";
import { render, screen } from "@testing-library/react";
import LatestNewsServer from "@/components/LatestNewsServer";

jest.mock("@/layouts/home/LatestNews", () => ({
  __esModule: true,
  default: ({ data, newsLetters }: any) => (
    <div data-testid="latest-news-client">
      <div data-testid="data-prop">{JSON.stringify(data)}</div>
      <div data-testid="newsletters-prop">{JSON.stringify(newsLetters)}</div>
    </div>
  ),
}));

jest.mock("@/services/getNews", () => ({
  getNewsLetters: jest.fn(async (locale: string) => [
    { title: `NL for ${locale}`, slug: "one" },
  ]),
}));

jest.mock("@/lib/locale", () => ({
  getLocaleFromCookies: jest.fn(async () => "en-US"),
}));

describe("LatestNewsServer", () => {
  it("fetches locale, newsletters and passes them with data to LatestNewsClient", async () => {
    const mockData = { title: "Latest News Section" } as any;

    // Call the async server component as a function and render its result
    const element = await LatestNewsServer({ data: mockData } as any);
    render(element);

    const client = screen.getByTestId("latest-news-client");
    expect(client).toBeInTheDocument();

    const dataNode = screen.getByTestId("data-prop");
    const newslettersNode = screen.getByTestId("newsletters-prop");

    expect(dataNode.textContent).toContain("Latest News Section");
    expect(newslettersNode.textContent).toContain("NL for en-US");
  });
});
