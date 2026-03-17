import * as service from "@/services/getSubNavbar";
import {
  NavItem,
  NavLink,
  NavSection,
  __testables,
  getSubNavConfig,
} from "@/utils/subNavConfig";

jest.mock("@/services/getSubNavbar");

const { camelCaseSlug, convertNavLink, convertNavItem, convertNavSection } =
  __testables;

describe("camelCaseSlug", () => {
  it("should convert dashed slug to camelCase", () => {
    expect(camelCaseSlug("members-navigation")).toBe("membersNavigation");
    expect(camelCaseSlug("my-test-slug")).toBe("myTestSlug");
  });

  it("returns same string if no dashes", () => {
    expect(camelCaseSlug("dashboard")).toBe("dashboard");
  });
});

describe("convertNavLink", () => {
  it("should convert Contentful link entry to NavLink", () => {
    const entry = {
      fields: {
        title: "Home",
        url: "/home",
        isInternal: true,
      },
    };

    const result: NavLink = convertNavLink(entry);
    expect(result).toEqual({
      text: "Home",
      href: "/home",
      slug: "",
      isInternal: true,
    });
  });

  it("should fallback to defaults for missing data", () => {
    const entry = { fields: {} };

    const result = convertNavLink(entry);
    expect(result).toEqual({
      text: "",
      href: "/",
      slug: "",
      isInternal: true,
    });
  });
});

describe("convertNavItem", () => {
  it("should return a dropdown NavItem when links exist", () => {
    const entry = {
      fields: {
        title: "Services",
        links: [
          { fields: { title: "A", url: "/a" } },
          { fields: { title: "B", url: "/b" } },
        ],
      },
    };

    const result: NavItem = convertNavItem(entry);

    expect(result.text).toBe("Services");
    expect(result.dropDown?.length).toBe(2);
    expect(result.dropDown?.[0]).toEqual({
      text: "A",
      href: "/a",
      slug: "",
      isInternal: true,
    });
  });

  it("should return a normal NavItem when no dropdown", () => {
    const entry = {
      fields: {
        title: "About",
        url: "/about",
        isInternal: false,
        linkedFormSlug: "contact-form",
      },
    };

    const result = convertNavItem(entry);

    expect(result).toEqual({
      text: "About",
      href: "/about",
      slug: "",
      linkedFormSlug: "contact-form",
      isInternal: false,
    });
  });
});

describe("convertNavSection", () => {
  it("should convert a section with items", () => {
    const entry = {
      fields: {
        title: "Main Menu",
        links: [
          {
            fields: {
              title: "Home",
              url: "/home",
            },
          },
        ],
      },
    };

    const result: NavSection = convertNavSection(entry);

    expect(result.title).toBe("Main Menu");
    expect(result.items?.length).toBe(1);
    expect(result.items?.[0].text).toBe("Home");
  });

  it("should return section with empty items when no links present", () => {
    const entry = { fields: { title: "Empty" } };

    const result = convertNavSection(entry);

    expect(result).toEqual({
      title: "Empty",
      items: [],
    });
  });
});

// ---------------- getSubNavConfig ----------------

describe("getSubNavConfig", () => {
  it("should convert API data into dynamic navigation object", async () => {
    // mock API response
    (service.getSubNavbar as jest.Mock).mockResolvedValue({
      fields: {
        links: [
          {
            fields: {
              slug: "member-support",
              title: "Support",
              links: [
                {
                  fields: { title: "FAQ", url: "/faq" },
                },
              ],
            },
          },
        ],
      },
    });

    const result = await getSubNavConfig();

    expect(result).toHaveProperty("memberSupport");

    expect(result.memberSupport).toEqual({
      title: "Support",
      items: [
        {
          text: "FAQ",
          href: "/faq",
          linkedFormSlug: undefined,
          slug: "",
          isInternal: true,
        },
      ],
      subNavbarAlignment: undefined,
    });
  });

  it("should return empty object when no valid links", async () => {
    (service.getSubNavbar as jest.Mock).mockResolvedValue({
      fields: {},
    });

    const result = await getSubNavConfig();
    expect(result).toEqual({});
  });
});
