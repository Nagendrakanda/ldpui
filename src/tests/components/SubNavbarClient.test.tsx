import React from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import { usePathname } from "next/navigation";
import SubNavbarClient from "@/components/sub-navbar/SubNavbarClient";

jest.mock("next/navigation", () => ({
  usePathname: jest.fn(),
}));

const data = {
  testPersonaNavigation: {
    items: [
      {
        text: "NoDropdownLink",
        href: "/testpersona/page",
      },
      {
        text: "HasDropdown",
        dropDown: [
          {
            text: "InternalLink",
            href: "/internal",
            isInternal: true,
          },
          {
            text: "InternalWithForm",
            href: "/internal-form",
            isInternal: true,
            linkedFormSlug: "abc",
          },
          {
            text: "ExternalLink",
            href: "https://google.com",
            isInternal: false,
          },
        ],
      },
    ],
  },
};
const mockData = JSON.parse(JSON.stringify(data));

describe("SubNavbarClient", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    // default pathname that matches the mock persona key
    (usePathname as jest.Mock).mockReturnValue("/testPersonaNavigation/home");
  });

  test("returns null when no persona is matched", () => {
    (usePathname as jest.Mock).mockReturnValue("/unknown/path");

    const { container } = render(<SubNavbarClient subNavConfig={mockData} />);

    expect(container.firstChild).toBeNull();
  });

  test("renders desktop navigation when persona matches", () => {
    render(<SubNavbarClient subNavConfig={mockData} />);

    expect(screen.getByRole("navigation")).toBeInTheDocument();
  });

  test("opens and closes dropdown using click and Escape key", () => {
    render(<SubNavbarClient subNavConfig={mockData} />);

    const button = screen.getByRole("button", { name: /HasDropdown/i });

    expect(button).toHaveAttribute("aria-expanded", "false");

    fireEvent.click(button);
    expect(button).toHaveAttribute("aria-expanded", "true");

    fireEvent.keyDown(document, { key: "Escape" });

    expect(button).toHaveAttribute("aria-expanded", "false");
  });

  test("opens dropdown using Space and Enter keys", () => {
    render(<SubNavbarClient subNavConfig={mockData} />);

    const button = screen.getByRole("button", { name: /HasDropdown/i });

    fireEvent.keyDown(button, { key: " " });
    expect(button).toHaveAttribute("aria-expanded", "true");

    fireEvent.keyDown(button, { key: "Enter" });
    expect(button).toHaveAttribute("aria-expanded", "false");
  });

  test("closes dropdown when clicking outside", () => {
    render(<SubNavbarClient subNavConfig={mockData} />);

    const button = screen.getByRole("button", { name: /HasDropdown/i });

    fireEvent.click(button);
    expect(button).toHaveAttribute("aria-expanded", "true");

    fireEvent.mouseDown(document.body);

    expect(button).toHaveAttribute("aria-expanded", "false");
  });

  test("ArrowUp and ArrowDown move between dropdown items", () => {
    render(<SubNavbarClient subNavConfig={mockData} />);

    const button = screen.getByRole("button", { name: /HasDropdown/i });

    fireEvent.click(button);

    const items = screen.getAllByRole("menuitem");

    items[0].focus();

    fireEvent.keyDown(items[0], { key: "ArrowDown" });
    expect(items[1]).toHaveFocus();

    fireEvent.keyDown(items[1], { key: "ArrowUp" });
    expect(items[0]).toHaveFocus();
  });

  test("internal and external dropdown links both render", () => {
    render(<SubNavbarClient subNavConfig={mockData} />);

    fireEvent.click(screen.getByRole("button", { name: /HasDropdown/i }));

    expect(screen.getByText("InternalLink").closest("a")).toHaveAttribute(
      "href",
      "/internal",
    );

    expect(screen.getByText("InternalWithForm").closest("a")).toHaveAttribute(
      "href",
      "/internal-form?form=abc",
    );

    expect(screen.getByText("ExternalLink").closest("a")).toHaveAttribute(
      "target",
      "_blank",
    );
  });

  test("nav aria-label contains pretty name and link marks current page", () => {
    // pathname that matches the simple href to mark current page
    (usePathname as jest.Mock).mockReturnValue("/testpersona/page");

    render(<SubNavbarClient subNavConfig={mockData} />);

    const nav = screen.getByRole("navigation");
    // prettyName should be present in aria-label (Test Persona Navigation)
    expect(nav.getAttribute("aria-label")?.toLowerCase()).toContain(
      "test persona navigation",
    );

    // the first link should be marked as current when pathname startsWith its href
    const firstLink = screen
      .getByText("NoDropdownLink")
      .closest("a") as HTMLAnchorElement;
    expect(firstLink).toHaveAttribute("aria-current", "page");
  });

  test("pressing Escape on a menu item closes and focuses toggle button", () => {
    render(<SubNavbarClient subNavConfig={mockData} />);

    const button = screen.getByRole("button", { name: /HasDropdown/i });
    fireEvent.click(button);

    const items = screen.getAllByRole("menuitem");
    // focus first item and press Escape
    items[0].focus();
    fireEvent.keyDown(items[0], { key: "Escape" });

    // toggle should be collapsed and have focus
    expect(button).toHaveAttribute("aria-expanded", "false");
    expect(button).toHaveFocus();
  });

  test("adds alignment class and tab focus class", () => {
    const alignedConfig = {
      testPersonaNavigation: {
        ...mockData.testPersonaNavigation,
        subNavbarAlignment: "center",
      },
    };
    render(<SubNavbarClient subNavConfig={alignedConfig} />);
    const nav = screen.getByRole("navigation");
    expect(nav.className).toContain("subnav-align-center");

    fireEvent.keyDown(document, { key: "Tab" });
    const wrapper = nav.closest("div") as HTMLDivElement;
    expect(wrapper.className).toContain("subnav-tab-focus");
  });

  test("typeahead focuses matching dropdown item", () => {
    render(<SubNavbarClient subNavConfig={mockData} />);
    const button = screen.getByRole("button", { name: /HasDropdown/i });
    fireEvent.click(button);

    const dropdown = screen.getByRole("menu");
    fireEvent.keyDown(dropdown, { key: "i" });
    const target = screen.getByRole("menuitem", { name: "InternalLink" });
    expect(target).toHaveFocus();
  });

  test("does not render overview link and home link uses exact match", () => {
    const customConfig = {
      testPersonaNavigation: {
        items: [
          { text: "Home", href: "/testpersona/home", slug: "home" },
          { text: "Overview", href: "/testpersona/overview", slug: "overview" },
        ],
      },
    };

    (usePathname as jest.Mock).mockReturnValue("/testpersona/home/child");
    render(<SubNavbarClient subNavConfig={customConfig as any} />);

    expect(screen.queryByText("Overview")).toBeNull();
    const homeLink = screen.getByText("Home").closest("a") as HTMLAnchorElement;
    expect(homeLink).not.toHaveAttribute("aria-current", "page");
  });
  test("renders nothing for empty config", () => {
    (usePathname as jest.Mock).mockReturnValue("/testPersonaNavigation/home");
    const { container } = render(<SubNavbarClient subNavConfig={{}} />);
    expect(container.firstChild).toBeNull();
  });

  test("renders nothing for missing items", () => {
    (usePathname as jest.Mock).mockReturnValue("/testPersonaNavigation/home");
    const { container } = render(
      <SubNavbarClient subNavConfig={{ testPersonaNavigation: {} }} />,
    );
    expect(container.firstChild).toBeNull();
  });

  test("handles invalid persona gracefully", () => {
    (usePathname as jest.Mock).mockReturnValue("/invalidPersona/home");
    const { container } = render(<SubNavbarClient subNavConfig={mockData} />);
    expect(container.firstChild).toBeNull();
  });
});
