import { cookies } from "next/headers";
import { setLocaleAction, getLocaleFromCookies } from "@/lib/locale";
import { LANGUAGE_TO_LOCALE, UITexts } from "@/utils/constants";

jest.mock("next/headers", () => ({
  cookies: jest.fn(),
}));

const mockedCookies = cookies as jest.Mock;

describe("locale lib", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("sets the locale cookie with correct name, value and options", async () => {
    const setMock = jest.fn();
    mockedCookies.mockReturnValue({ set: setMock });

    await setLocaleAction("es-US");

    expect(mockedCookies).toHaveBeenCalledTimes(1);
    expect(setMock).toHaveBeenCalledWith(UITexts.Locale, "es-US", {
      path: "/",
      maxAge: 60 * 60 * 24 * 365,
    });
  });

  it("returns the locale value from cookies when present", async () => {
    const getMock = jest.fn().mockReturnValue({ value: "es-US" });
    mockedCookies.mockReturnValue({ get: getMock });

    const result = await getLocaleFromCookies();

    expect(mockedCookies).toHaveBeenCalledTimes(1);
    expect(getMock).toHaveBeenCalledWith(UITexts.Locale);
    expect(result).toBe("es-US");
  });

  it("falls back to default English locale when cookie is missing", async () => {
    const getMock = jest.fn().mockReturnValue(undefined);
    mockedCookies.mockReturnValue({ get: getMock });

    const result = await getLocaleFromCookies();

    expect(mockedCookies).toHaveBeenCalledTimes(1);
    expect(getMock).toHaveBeenCalledWith(UITexts.Locale);
    expect(result).toBe(LANGUAGE_TO_LOCALE.English);
  });
});
