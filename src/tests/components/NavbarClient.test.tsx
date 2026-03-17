import React from "react";
import {
  render,
  screen,
  fireEvent,
  waitFor,
  within,
} from "@testing-library/react";
import NavbarClient from "@/components/navbar/NavbarClient";
import { UITexts, LANGUAGE_TO_LOCALE } from "@/utils/constants";
import { BREAKPOINTS } from "@/utils/commonHelper";
import type {
  NavbarData,
  MobileNavConfig,
  MobileNavSection,
  MobileNavItem,
  MobileNavSubItem,
} from "@/types/navbar.types";

jest.mock("next/router", () => ({}));

jest.mock("next/navigation", () => {
  const actual = jest.requireActual("next/navigation");
  return {
    __esModule: true,
    ...actual,
    usePathname: jest.fn(),
    useRouter: jest.fn(),
  };
});

jest.mock("next/link", () => {
  return ({ href, children, ...rest }: any) => (
    // eslint-disable-next-line jsx-a11y/anchor-is-valid
    <a href={href} {...rest}>
      {children}
    </a>
  );
});

jest.mock("next/image", () => {
  return function MockImage(props: any) {
    return <img {...props} alt="test-icon" />;
  };
});

jest.mock("@/lib/locale", () => ({
  __esModule: true,
  setLocaleAction: jest.fn().mockResolvedValue(undefined),
}));

const { usePathname, useRouter } = jest.requireMock("next/navigation");
const { setLocaleAction } = jest.requireMock("@/lib/locale");

function createMobileNavSection(): MobileNavSection {
  const dropdownItem: MobileNavItem = {
    text: "Member Dropdown",
    dropDown: [
      {
        text: "Sub Item 1",
        href: "/members/sub-1",
        isInternal: true,
      } as MobileNavSubItem,
    ],
  };

  const simpleItem: MobileNavItem = {
    text: "Member Simple",
    href: "/members/simple",
    isInternal: true,
  };

  return {
    title: "Members",
    items: [dropdownItem, simpleItem],
    href: "",
  };
}

function createMobileNavConfig(): MobileNavConfig {
  const membersSection = createMobileNavSection();
  const emptySection: MobileNavSection = {
    title: "Empty",
    items: [],
    href: "",
  };

  return {
    memberNavigation: membersSection,
    providerNavigation: emptySection,
    brokerNavigation: emptySection,
    aboutUsNavigation: emptySection,
  };
}

function createNavbarData(
  overrides?: Partial<NavbarData["fields"]>,
): NavbarData {
  const baseFields: NavbarData["fields"] = {
    headerImg: [
      {
        fields: {
          file: {
            url: "//logo.png",
          },
        },
      },
    ],
    headerLinks: [
      { fields: { title: "Members", url: "/members" } },
      { fields: { title: "Providers", url: "/providers" } },
    ],
    mobileHeaderLinks: [],
    headerForm: [
      {
        fields: {
          placeholder: "Search site",
        },
      },
    ],
    headerLanguages: [UITexts.english, UITexts.spanish],
    loginLinks: [
      {
        fields: {
          title: "Login Internal",
          url: "/login/internal",
          isInternal: true,
        },
      },
      {
        fields: {
          title: "Login External",
          url: "https://example.com/login",
          isInternal: false,
        },
      },
    ],
    headerButton: [
      {
        fields: {
          title: "Find Dentist",
          link: [
            {
              fields: {
                title: "Find Dentist Link",
                url: "/find-dentist",
                isInternal: true,
              },
            },
          ],
        },
      },
      {
        fields: {
          title: "Login Button",
          link: [],
        },
      },
    ],
    icons: [
      { fields: { file: { url: "//search.png" } } } as any,
      { fields: { file: { url: "//globe.png" } } } as any,
      { fields: { file: { url: "//user.png" } } } as any,
      { fields: { file: { url: "//hamburger.png" } } } as any,
    ],
  };

  return {
    fields: { ...baseFields, ...overrides },
  } as NavbarData;
}

function createNavProps(overrides?: Partial<NavbarData["fields"]>) {
  const desktopNavData = createNavbarData(overrides);
  const MobileNavData = createMobileNavConfig();

  return {
    navData: {
      desktopNavData,
      MobileNavData,
    },
  } as any;
}

describe("NavbarClient", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (usePathname as jest.Mock).mockReturnValue("/members/home");
    (useRouter as jest.Mock).mockReturnValue({ refresh: jest.fn() });
    Object.defineProperty(window, "scrollTo", {
      configurable: true,
      value: jest.fn(),
      writable: true,
    });
  });

  test("renders desktop navbar with menu, search, login and find dentist", () => {
    const props = createNavProps();

    render(<NavbarClient {...props} locale={LANGUAGE_TO_LOCALE.English} />);

    const nav = screen.getByRole("navigation", {
      name: UITexts.mainNavigation,
    });
    expect(nav).toBeInTheDocument();

    const desktopMenuItems = screen.getAllByText(/Members|Providers/);
    expect(desktopMenuItems.length).toBeGreaterThanOrEqual(2);

    const desktopSearchRegion = screen.getByRole("search", {
      name: UITexts.siteSearch,
    });
    const searchInput = desktopSearchRegion.querySelector(
      'input[aria-label="Search the website"]',
    ) as HTMLInputElement;
    expect(searchInput).not.toBeNull();
    expect(searchInput.placeholder).toBe("Search site");

    const findDentistButton = screen.getByRole("link", {
      name: UITexts.findDentistNearYou,
    });
    expect(findDentistButton).toHaveAttribute("href", "/find-dentist");

    const loginToggle = screen.getAllByText("Login Button")[0];
    fireEvent.click(loginToggle.closest("button") as HTMLButtonElement);

    const desktopLoginMenu = screen.getByRole("menu", {
      name: UITexts.loginOptions,
    });
    const loginItems = within(desktopLoginMenu).getAllByRole("menuitem", {
      name: /Login/,
    });
    expect(loginItems.length).toBe(2);
  });

  test("marks current desktop menu item based on pathname", () => {
    (usePathname as jest.Mock).mockReturnValue("/members/profile");

    const props = createNavProps();

    render(<NavbarClient {...props} locale={LANGUAGE_TO_LOCALE.English} />);

    const currentLink = screen.getByRole("link", { name: "Members" });
    expect(currentLink).toHaveAttribute("aria-current", "page");
  });

  test("changes language and calls setLocaleAction and router.refresh", async () => {
    const refreshMock = jest.fn();
    (useRouter as jest.Mock).mockReturnValue({ refresh: refreshMock });

    const props = createNavProps();

    render(<NavbarClient {...props} locale={LANGUAGE_TO_LOCALE.English} />);

    const langButton = screen.getByRole("button", {
      name: `${UITexts.languageSelection} ${UITexts.english}`,
    });

    fireEvent.click(langButton);

    const spanishOption = screen.getByRole("menuitem", {
      name: UITexts.spanish,
    });

    fireEvent.click(spanishOption);

    await waitFor(() => {
      expect(setLocaleAction).toHaveBeenCalledWith(LANGUAGE_TO_LOCALE.Spanish);
      expect(refreshMock).toHaveBeenCalled();
    });
  });

  test("selecting same language closes dropdown without calling setLocaleAction", async () => {
    const props = createNavProps({ headerLanguages: [UITexts.english] });

    render(<NavbarClient {...props} locale={LANGUAGE_TO_LOCALE.English} />);

    const langButton = screen.getByRole("button", {
      name: `${UITexts.languageSelection} ${UITexts.english}`,
    });

    fireEvent.click(langButton);

    const englishOption = screen.getByRole("menuitem", {
      name: UITexts.english,
    });
    fireEvent.click(englishOption);

    await waitFor(() => {
      expect(setLocaleAction).not.toHaveBeenCalled();
      expect(langButton).toHaveAttribute("aria-expanded", "false");
    });
  });

  test("falls back to English locale for unknown language", async () => {
    const props = createNavProps({ headerLanguages: ["French"] });

    render(<NavbarClient {...props} locale={LANGUAGE_TO_LOCALE.English} />);

    const langButton = screen.getByRole("button", {
      name: `${UITexts.languageSelection} French`,
    });

    fireEvent.click(langButton);

    const frenchOption = screen.getByRole("menuitem", { name: "French" });

    fireEvent.click(frenchOption);

    await waitFor(() => {
      expect(setLocaleAction).not.toHaveBeenCalled();
    });
  });

  test("mobile menu toggle sets body overflow and footer inert", () => {
    const footer = document.createElement("footer");
    document.body.appendChild(footer);

    const props = createNavProps();

    render(<NavbarClient {...props} locale={LANGUAGE_TO_LOCALE.English} />);

    const hamburger = screen.getByRole("button", {
      name: UITexts.openNavigationMenu,
    });

    fireEvent.click(hamburger);

    expect(document.body.style.overflow).toBe("hidden");
    expect(footer.getAttribute("inert")).toBe("");

    fireEvent.click(hamburger);

    expect(document.body.style.overflow).toBe("");
    expect(footer.hasAttribute("inert")).toBe(false);
  });

  test("resize closes mobile menu and resets dropdowns", () => {
    const props = createNavProps();

    render(<NavbarClient {...props} locale={LANGUAGE_TO_LOCALE.English} />);

    const hamburger = screen.getByRole("button", {
      name: UITexts.openNavigationMenu,
    });

    fireEvent.click(hamburger);

    const mobileLoginButtons = screen.getAllByLabelText(UITexts.loginOptions);
    const mobileLoginButton = mobileLoginButtons[0] as HTMLButtonElement;
    fireEvent.click(mobileLoginButton);

    const mobileLangButton = screen.getByRole("button", {
      name: /Icon English/i,
    });
    fireEvent.click(mobileLangButton);

    (globalThis as any).innerWidth = BREAKPOINTS.lg;
    fireEvent(window, new Event("resize"));

    const mobileMenu = screen.getByLabelText(UITexts.mobileNavigationMenu);
    expect(mobileMenu.className).not.toContain("show");

    expect(mobileLoginButton).toHaveAttribute("aria-expanded", "false");
    expect(mobileLangButton).toHaveAttribute("aria-expanded", "false");
  });

  test("mobile submenu navigation and accordion behavior", () => {
    const props = createNavProps();

    render(<NavbarClient {...props} locale={LANGUAGE_TO_LOCALE.English} />);

    const hamburger = screen.getByRole("button", {
      name: UITexts.openNavigationMenu,
    });
    fireEvent.click(hamburger);

    const membersSectionButton = screen.getByRole("button", {
      name: /Members/,
    });
    fireEvent.click(membersSectionButton);

    const submenu = screen.getAllByLabelText(/Members.*submenu/)[0];
    expect(submenu).toBeInTheDocument();

    const accordionToggle = screen.getByRole("button", {
      name: /Member Dropdown/,
    });
    fireEvent.click(accordionToggle);

    const submenuLink = screen.getByText("Sub Item 1");
    expect(submenuLink).toBeInTheDocument();

    const simpleLink = screen.getByRole("link", { name: "Member Simple" });
    simpleLink.addEventListener("click", (e) => e.preventDefault());
    fireEvent.click(simpleLink);

    const mobileMenu = screen.getByLabelText(UITexts.mobileNavigationMenu);
    expect(mobileMenu.className).not.toContain("show");
  });

  test("clicking outside closes desktop and mobile dropdowns", async () => {
    jest.useFakeTimers();

    const props = createNavProps();

    render(<NavbarClient {...props} locale={LANGUAGE_TO_LOCALE.English} />);

    // Desktop language dropdown
    const langButton = screen.getByRole("button", {
      name: `${UITexts.languageSelection} ${UITexts.english}`,
    });
    fireEvent.click(langButton);

    jest.runAllTimers();
    fireEvent.click(document.body);

    await waitFor(() => {
      expect(
        screen.queryByRole("button", { name: UITexts.english }),
      ).not.toBeInTheDocument();
    });

    // Desktop login dropdown
    const loginToggle = screen.getAllByText("Login Button")[0];
    const loginToggleButton = loginToggle.closest(
      "button",
    ) as HTMLButtonElement;
    fireEvent.click(loginToggleButton);
    fireEvent.click(document.body);

    await waitFor(() => {
      expect(loginToggleButton).toHaveAttribute("aria-expanded", "false");
    });

    // Mobile dropdowns
    const hamburger = screen.getByRole("button", {
      name: UITexts.openNavigationMenu,
    });
    fireEvent.click(hamburger);

    const mobileLoginButtons = screen.getAllByLabelText(UITexts.loginOptions);
    const mobileLoginButton = mobileLoginButtons[0] as HTMLButtonElement;
    fireEvent.click(mobileLoginButton);

    const mobileLangButtons = screen.getAllByRole("button", {
      name: new RegExp(UITexts.english, "i"),
    });
    const mobileLangWrapperButton = mobileLangButtons[
      mobileLangButtons.length - 1
    ] as HTMLButtonElement;
    fireEvent.click(mobileLangWrapperButton);

    jest.runAllTimers();
    fireEvent.click(document.body);

    await waitFor(() => {
      expect(mobileLoginButton).toHaveAttribute("aria-expanded", "false");
    });

    jest.useRealTimers();
  });

  test("focus trap keeps focus within mobile menu", async () => {
    const props = createNavProps();

    render(<NavbarClient {...props} locale={LANGUAGE_TO_LOCALE.English} />);

    const hamburger = screen.getByRole("button", {
      name: UITexts.openNavigationMenu,
    });
    fireEvent.click(hamburger);

    const mobileMenu = screen.getByLabelText(UITexts.mobileNavigationMenu);

    const focusable = mobileMenu.querySelectorAll<HTMLElement>(
      'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])',
    );

    expect(focusable.length).toBeGreaterThan(0);

    await waitFor(() => {
      expect(focusable[0]).toHaveFocus();
    });

    focusable[0].focus();
    fireEvent.keyDown(mobileMenu, { key: "Tab", shiftKey: true });

    const last = focusable[focusable.length - 1];
    expect(last).toHaveFocus();

    last.focus();
    fireEvent.keyDown(mobileMenu, { key: "Tab" });

    expect(focusable[0]).toHaveFocus();
  });

  test("auto-opens submenu when only one mobile section exists", async () => {
    const singleSectionProps = {
      navData: {
        desktopNavData: createNavbarData(),
        MobileNavData: {
          memberNavigation: createMobileNavSection(),
          providerNavigation: null,
          brokerNavigation: null,
          aboutUsNavigation: null,
        },
      },
    } as any;

    render(
      <NavbarClient
        {...singleSectionProps}
        locale={LANGUAGE_TO_LOCALE.English}
      />,
    );

    fireEvent.click(
      screen.getByRole("button", { name: UITexts.openNavigationMenu }),
    );

    await waitFor(() => {
      expect(
        screen.getAllByLabelText(new RegExp(`Members${UITexts.submenu}`))
          .length,
      ).toBeGreaterThan(0);
    });
  });

  test("submenu back button returns to main mobile menu", async () => {
    const props = createNavProps();
    render(<NavbarClient {...props} locale={LANGUAGE_TO_LOCALE.English} />);

    fireEvent.click(
      screen.getByRole("button", { name: UITexts.openNavigationMenu }),
    );
    fireEvent.click(screen.getByRole("button", { name: /Members/ }));

    const backBtn = screen.getByRole("button", { name: UITexts.backToMenu });
    fireEvent.click(backBtn);

    await waitFor(() => {
      expect(
        screen.getByLabelText(UITexts.mobileNavigationMenu),
      ).toBeInTheDocument();
    });
  });

  test("desktop language dropdown closes on focusout outside", async () => {
    const props = createNavProps();
    render(<NavbarClient {...props} locale={LANGUAGE_TO_LOCALE.English} />);

    const langBtn = screen.getByRole("button", {
      name: `${UITexts.languageSelection} ${UITexts.english}`,
    });
    fireEvent.click(langBtn);

    const outside = document.createElement("button");
    document.body.appendChild(outside);
    outside.focus();

    fireEvent.click(document.body);

    await waitFor(() => {
      expect(langBtn).toHaveAttribute("aria-expanded", "false");
    });
  });

  test("submenu mobile login and language dropdowns close on outside click", async () => {
    jest.useFakeTimers();
    const props = createNavProps({
      headerButton: [
        {
          fields: {
            title: "Find Dentist",
            showButtonInMobileView: false,
            link: [
              {
                fields: {
                  title: "Find",
                  url: "/find-dentist",
                  isInternal: true,
                },
              },
            ],
          },
        },
        {
          fields: { title: "Login Button", link: [] },
        },
      ] as any,
    });

    render(<NavbarClient {...props} locale={LANGUAGE_TO_LOCALE.English} />);
    fireEvent.click(
      screen.getByRole("button", { name: UITexts.openNavigationMenu }),
    );
    fireEvent.click(screen.getByRole("button", { name: /Members/ }));

    const loginBtns = screen.getAllByRole("button", {
      name: UITexts.loginOptions,
    });
    const submenuLoginBtn = loginBtns[
      loginBtns.length - 1
    ] as HTMLButtonElement;
    fireEvent.click(submenuLoginBtn);
    expect(submenuLoginBtn).toHaveAttribute("aria-expanded", "true");
    fireEvent.click(document.body);
    await waitFor(() => {
      expect(submenuLoginBtn).toHaveAttribute("aria-expanded", "false");
    });

    const submenuLangBtns = screen.getAllByRole("button", {
      name: new RegExp(UITexts.english, "i"),
    });
    const submenuLangBtn = submenuLangBtns[
      submenuLangBtns.length - 1
    ] as HTMLButtonElement;
    fireEvent.click(submenuLangBtn);
    jest.runAllTimers();
    fireEvent.click(document.body);
    await waitFor(() => {
      expect(submenuLangBtn).toHaveAttribute("aria-expanded", "false");
    });
    jest.useRealTimers();
  });

  test("desktop and mobile search submit only when keyword is non-empty", async () => {
    const pushMock = jest.fn();
    (useRouter as jest.Mock).mockReturnValue({
      refresh: jest.fn(),
      push: pushMock,
    });
    const props = createNavProps();
    render(<NavbarClient {...props} locale={LANGUAGE_TO_LOCALE.English} />);

    const desktopSearchRegion = screen.getByRole("search", {
      name: UITexts.siteSearch,
    });
    const desktopSearchInput = desktopSearchRegion.querySelector(
      'input[aria-label="Search the website"]',
    ) as HTMLInputElement;

    fireEvent.change(desktopSearchInput, { target: { value: "   " } });
    fireEvent.submit(desktopSearchRegion as HTMLFormElement);
    expect(pushMock).not.toHaveBeenCalled();

    fireEvent.change(desktopSearchInput, { target: { value: "dental plan" } });
    fireEvent.keyDown(desktopSearchInput, { key: "Enter" });
    await waitFor(() => {
      expect(pushMock).toHaveBeenCalledWith("/search?q=dental+plan");
    });

    fireEvent.click(
      screen.getByRole("button", { name: UITexts.openNavigationMenu }),
    );
    const mobileInputs = screen.getAllByLabelText(UITexts.searchWebsite);
    const mobileSearchInput = mobileInputs[
      mobileInputs.length - 1
    ] as HTMLInputElement;
    fireEvent.change(mobileSearchInput, {
      target: { value: "providers near me" },
    });
    fireEvent.keyDown(mobileSearchInput, { key: "Enter" });
    await waitFor(() => {
      expect(pushMock).toHaveBeenCalledWith("/search?q=providers+near+me");
    });
  });

  test("auto-opens submenu dropdown when active sub-item matches pathname", async () => {
    (usePathname as jest.Mock).mockReturnValue("/members/sub-1");
    const props = createNavProps();

    render(<NavbarClient {...props} locale={LANGUAGE_TO_LOCALE.English} />);

    fireEvent.click(
      screen.getByRole("button", { name: UITexts.openNavigationMenu }),
    );
    fireEvent.click(screen.getByRole("button", { name: /Members/ }));

    const dropdown = screen.getByRole("button", {
      name: /Member Dropdown/,
    });
    // auto-open should set the accordion content to open without manual click
    const content = screen
      .getByText("Sub Item 1")
      .closest(".submenu-dropdown") as HTMLElement;
    expect(content.className).toContain("mobile-accordion-open");

    // active link should be highlighted
    const activeLink = screen.getByText("Sub Item 1");
    expect(activeLink.className).toContain("mobile-active");
    expect(dropdown).toBeInTheDocument();
  });

  test("desktop language dropdown supports typeahead focus", async () => {
    const props = createNavProps();
    render(<NavbarClient {...props} locale={LANGUAGE_TO_LOCALE.English} />);

    const langButton = screen.getByRole("button", {
      name: `${UITexts.languageSelection} ${UITexts.english}`,
    });
    fireEvent.click(langButton);

    langButton.focus();
    fireEvent.keyDown(langButton, { key: "s" });

    expect(
      screen.getByRole("menuitem", { name: UITexts.spanish }),
    ).toBeInTheDocument();
  });

  test("sanitizes search term by removing protocol and trailing slashes", async () => {
    const pushMock = jest.fn();
    (useRouter as jest.Mock).mockReturnValue({
      refresh: jest.fn(),
      push: pushMock,
    });
    const props = createNavProps();
    render(<NavbarClient {...props} locale={LANGUAGE_TO_LOCALE.English} />);

    const desktopSearchRegion = screen.getByRole("search", {
      name: UITexts.siteSearch,
    });
    const desktopSearchInput = desktopSearchRegion.querySelector(
      'input[aria-label="Search the website"]',
    ) as HTMLInputElement;

    fireEvent.change(desktopSearchInput, {
      target: { value: "https://www.example.com/path/" },
    });
    fireEvent.submit(desktopSearchRegion as HTMLFormElement);

    await waitFor(() => {
      expect(pushMock).toHaveBeenCalledWith("/search?q=example.com%2Fpath");
    });
  });

  test("mobile login dropdown supports typeahead focus", async () => {
    const props = createNavProps();
    render(<NavbarClient {...props} locale={LANGUAGE_TO_LOCALE.English} />);

    fireEvent.click(
      screen.getByRole("button", { name: UITexts.openNavigationMenu }),
    );

    const mobileLoginButtons = screen.getAllByLabelText(UITexts.loginOptions);
    const mobileLoginButton = mobileLoginButtons[0] as HTMLButtonElement;
    fireEvent.click(mobileLoginButton);

    const loginLink = screen.getByRole("menuitem", {
      name: "Login Internal",
    });
    fireEvent.keyDown(loginLink, { key: "l" });

    await waitFor(() => {
      expect(loginLink).toHaveFocus();
    });
  });
});
