import React from "react";
import { render, screen, waitFor } from "@testing-library/react";
import { errorTexts, UITexts } from "@/utils/constants";
import GenericErrorHandlerComponent from "@/components/common/GenericErrorHandlerComponent";

jest.mock("next/image", () => (props: any) => (
  <img alt="test-image" {...props} />
));

jest.mock("next/link", () => (props: any) => (
  <a {...props}>{props.children}</a>
));

const getLocaleMock = jest.fn();

jest.mock("@/lib/locale", () => ({
  getLocaleFromCookies: () => getLocaleMock(),
}));

describe("GenericErrorHandlerComponent", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("renders English texts and home link by default", async () => {
    getLocaleMock.mockResolvedValueOnce("en-US");
    const texts = errorTexts.somethingWentWrong["en-US"];

    render(<GenericErrorHandlerComponent />);

    await waitFor(() => {
      expect(
        screen.getByRole("heading", { name: texts.title }),
      ).toBeInTheDocument();
    });

    expect(
      screen.getByText(texts.message, { exact: false }),
    ).toBeInTheDocument();

    const link = screen.getByRole("link", { name: texts.buttonText });
    expect(link).toBeInTheDocument();
    expect(link).toHaveAttribute("href", "/");

    const img = screen.getByRole("img", { name: UITexts.image });
    expect(img).toBeInTheDocument();
  });

  it("renders Spanish texts when locale is es-US", async () => {
    getLocaleMock.mockResolvedValueOnce("es-US");
    const texts = errorTexts.somethingWentWrong["es-US"];

    render(<GenericErrorHandlerComponent />);

    await waitFor(() => {
      expect(
        screen.getByRole("heading", { name: texts.title }),
      ).toBeInTheDocument();
    });

    expect(
      screen.getByText(texts.message, { exact: false }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: texts.buttonText }),
    ).toBeInTheDocument();
  });

  it("falls back to English when locale key is unsupported", async () => {
    getLocaleMock.mockResolvedValueOnce("fr-FR");
    const texts = errorTexts.somethingWentWrong["en-US"];

    render(<GenericErrorHandlerComponent />);

    await waitFor(() => {
      expect(
        screen.getByRole("heading", { name: texts.title }),
      ).toBeInTheDocument();
    });

    expect(
      screen.getByText(texts.message, { exact: false }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: texts.buttonText }),
    ).toBeInTheDocument();
  });
});
