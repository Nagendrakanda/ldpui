import React from "react";
import { render, screen } from "@testing-library/react";
import NewslettersServer from "@/components/NewslettersServer";

jest.mock("@/layouts/common/NewsSectionLayout", () => {
  const Mock = ({ newsEntries }: any) => (
    <div data-testid="news-layout">{JSON.stringify(newsEntries)}</div>
  );
  return {
    __esModule: true,
    default: Mock,
  };
});

const getNewsLettersMock = jest.fn();
const getLocaleFromCookiesMock = jest.fn();

jest.mock("@/services/getNews", () => ({
  getNewsLetters: (...args: any[]) => getNewsLettersMock(...args),
}));

jest.mock("@/lib/locale", () => ({
  getLocaleFromCookies: (...args: any[]) => getLocaleFromCookiesMock(...args),
}));

describe("NewslettersServer", () => {
  beforeEach(() => {
    getNewsLettersMock.mockReset();
    getLocaleFromCookiesMock.mockReset();
  });

  it("fetches locale and newsletters and normalizes slug", async () => {
    getLocaleFromCookiesMock.mockResolvedValue("en-US");

    const entries = [
      {
        sys: { id: "id-1" },
        fields: { slug: "explicit-slug", title: "First" },
      },
      {
        sys: { id: "id-2" },
        fields: { slug: 123 as any, title: "Second" },
      },
    ];

    getNewsLettersMock.mockResolvedValue(entries);

    const element = await NewslettersServer({} as any);

    render(<>{element}</>);

    expect(getLocaleFromCookiesMock).toHaveBeenCalledTimes(1);
    expect(getNewsLettersMock).toHaveBeenCalledWith("en-US");

    const json = screen.getByTestId("news-layout").textContent || "[]";
    const parsed = JSON.parse(json);

    expect(parsed).toHaveLength(2);
    expect(parsed[0].fields.slug).toBe("explicit-slug");
    // second entry should fall back to sys.id when slug is not a string
    expect(parsed[1].fields.slug).toBe("id-2");
  });
});
