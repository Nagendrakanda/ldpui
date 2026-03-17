import React from "react";
import { render, screen } from "@testing-library/react";
import PageNotFound from "@/components/common/PageNotFound";
import { errorTexts } from "@/utils/constants";

jest.mock("next/image", () => (props: any) => (
  <img {...props} alt="test-icon" />
));

jest.mock("next/link", () => (props: any) => (
  <a {...props}>{props.children}</a>
));

jest.mock("@/lib/locale", () => ({
  getLocaleFromCookies: jest.fn(async () => "en-US"),
}));

describe("PageNotFound", () => {
  it("renders status, message, and home link", () => {
    const texts = errorTexts.pageLoadError["en-US"];

    render(<PageNotFound />);

    // status heading
    expect(
      screen.getByRole("heading", { name: texts.pageNotFoundStatus }),
    ).toBeInTheDocument();

    // message
    expect(
      screen.getByText(texts.pageNotFoundMessage, { exact: false }),
    ).toBeInTheDocument();

    // back-home link
    const link = screen.getByRole("link", { name: texts.goBackHome });
    expect(link).toBeInTheDocument();
    expect(link).toHaveAttribute("href", "/");
  });
});
