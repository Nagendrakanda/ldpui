import { convertContentfulToBreadcrumbs } from "@/utils/breadcrumbs/breadcrumbCMSHelper";

describe("convertContentfulToBreadcrumbs", () => {
  it("returns empty array when contentful data is null or undefined", () => {
    expect(convertContentfulToBreadcrumbs(null)).toEqual([]);
    expect(convertContentfulToBreadcrumbs(undefined)).toEqual([] as any);
  });

  it("returns empty array when fields or links are missing", () => {
    expect(convertContentfulToBreadcrumbs({})).toEqual([]);
    expect(convertContentfulToBreadcrumbs({ fields: {} })).toEqual([]);
  });

  it("returns empty array when links is not an array", () => {
    const data: any = {
      fields: {
        links: { fields: { url: "/not-an-array", title: "X" } },
      },
    };

    expect(convertContentfulToBreadcrumbs(data)).toEqual([]);
  });

  it("maps Contentful links to breadcrumb items with fallbacks", () => {
    const contentfulData = {
      fields: {
        links: [
          {
            fields: {
              url: "/home",
              title: "Home",
            },
          },
          {
            // missing url and title should fall back to empty strings
            fields: {},
          },
          {
            // url only, missing title
            fields: {
              url: "/about",
            },
          },
          {
            // title only, missing url
            fields: {
              title: "Contact",
            },
          },
        ],
      },
    };

    const result = convertContentfulToBreadcrumbs(contentfulData as any);

    expect(result).toEqual([
      { path: "/home", label: "Home" },
      { path: "", label: "" },
      { path: "/about", label: "" },
      { path: "", label: "Contact" },
    ]);
  });
});
