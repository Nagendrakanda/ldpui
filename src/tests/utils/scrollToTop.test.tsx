import React from "react";
import { fireEvent, render, waitFor } from "@testing-library/react";
import { ScrollToTop } from "@/utils/scrollToTop";

jest.mock("next/navigation", () => ({
  usePathname: jest.fn(),
}));

describe("ScrollToTop", () => {
  const { usePathname } = require("next/navigation");

  const originalScrollTo = window.scrollTo;
  const originalAddEventListener = window.addEventListener;
  const originalRemoveEventListener = window.removeEventListener;

  beforeEach(() => {
    (usePathname as jest.Mock).mockReset();
    (globalThis as any).scrollTo = jest.fn();
    (globalThis as any).addEventListener = jest.fn();
    (globalThis as any).removeEventListener = jest.fn();
  });

  afterEach(() => {
    globalThis.scrollTo = originalScrollTo;
    globalThis.addEventListener = originalAddEventListener;
    globalThis.removeEventListener = originalRemoveEventListener;
  });

  it("scrolls to top on mount/pathname change and cleans up hashchange listener", async () => {
    let currentPath = "/initial";
    (usePathname as jest.Mock).mockImplementation(() => currentPath);

    const { rerender, unmount } = render(<ScrollToTop />);

    const scrollToMock = window.scrollTo as jest.Mock;
    const addListenerMock = window.addEventListener as jest.Mock;
    const removeListenerMock = window.removeEventListener as jest.Mock;

    await waitFor(() => {
      expect(scrollToMock).toHaveBeenCalledTimes(1);
    });

    expect(addListenerMock).toHaveBeenCalledWith(
      "hashchange",
      expect.any(Function),
    );

    currentPath = "/next";
    rerender(<ScrollToTop />);

    await waitFor(() => {
      expect(scrollToMock).toHaveBeenCalledTimes(2);
    });

    unmount();

    expect(removeListenerMock).toHaveBeenCalledWith(
      "hashchange",
      expect.any(Function),
    );
  });

  it("scrolls when clicking an anchor whose hash already matches the URL", async () => {
    (usePathname as jest.Mock).mockReturnValue("/initial");

    const target = document.createElement("section");
    target.id = "contact-us";
    const scrollIntoViewMock = jest.fn();
    (target as any).scrollIntoView = scrollIntoViewMock;
    document.body.appendChild(target);

    const anchor = document.createElement("a");
    anchor.href = "#contact-us";
    document.body.appendChild(anchor);

    render(<ScrollToTop />);

    window.history.replaceState(null, "", "/initial#contact-us");
    fireEvent.click(anchor);

    await waitFor(() => {
      expect(scrollIntoViewMock).toHaveBeenCalled();
    });

    target.remove();
    anchor.remove();
  });
});
