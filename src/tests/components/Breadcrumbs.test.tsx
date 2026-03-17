import React from "react";
import { render, screen } from "@testing-library/react";
import Breadcrumbs from "@/components/breadcrumbs/Breadcrumbs";

jest.mock("next/link", () => ({
  __esModule: true,
  default: ({ href, children }: any) => <a href={href}>{children}</a>,
}));

jest.mock("@fortawesome/react-fontawesome", () => ({
  FontAwesomeIcon: (props: any) => <span data-fa={String(props.icon)} />,
}));

// mock navigation hook
jest.mock("next/navigation", () => ({
  usePathname: jest.fn(),
}));

describe("Breadcrumbs component", () => {
  const { usePathname } = require("next/navigation");

  const sampleCrumbs = [
    { label: "Home", path: "/" },
    { label: "Section", path: "/section" },
    { label: "Page", path: "/section/page" },
  ];

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("renders desktop list for pathname /section/page", () => {
    (usePathname as jest.Mock).mockReturnValue("/section/page");

    render(<Breadcrumbs breadcrumbsData={sampleCrumbs} />);

    const items = screen
      .getAllByRole("listitem")
      .map((li) => li.textContent?.trim());
    expect(items).toEqual(expect.arrayContaining(["Home", "Section", "Page"]));
  });
});
