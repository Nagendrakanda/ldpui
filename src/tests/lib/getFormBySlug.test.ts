import { LANGUAGE_TO_LOCALE } from "@/utils/constants";
import { getFormBySlug } from "@/services/getFormBySlug";

const getEntries = jest.fn();
jest.mock("@/lib/contentfulClient", () => {
  return {
    __esModule: true,
    getContentfulClient: jest.fn(() => ({ getEntries })),
  };
});

describe("getFormBySlug", () => {
  beforeEach(() => {
    getEntries.mockReset();
  });

  it("fetches and maps form entry with default locale", async () => {
    const responseEntry = {
      fields: {
        title: "My Form",
        slug: "my-form",
        description: { nodeType: "doc" },
        backendApi: "https://api.example.com/form",
        rightSection: { some: "content" },
        formFields: [
          {
            fields: {
              label: "First Name",
              fieldId: "firstName",
              fieldType: "Text",
              placeholder: "Enter first name",
              required: true,
              column: 2,
              width: "full",
              options: ["opt1", "opt2"],
              order: 3,
              helperText: "Help text",
            },
          },
          {
            // exercises defaults when values are missing
            fields: {
              label: "Last Name",
              width: "half",
            },
          },
        ],
      },
    };

    getEntries.mockResolvedValue({ items: [responseEntry] });

    const result = await getFormBySlug("my-form");

    expect(getEntries).toHaveBeenCalledTimes(1);
    expect(getEntries).toHaveBeenCalledWith(
      expect.objectContaining({
        content_type: "form",
        "fields.slug": "my-form",
        include: 5,
        limit: 1,
        locale: LANGUAGE_TO_LOCALE.English,
      }),
    );

    expect(result).toEqual({
      title: "My Form",
      slug: "my-form",
      description: responseEntry.fields.description,
      backendApi: "https://api.example.com/form",
      rightSection: responseEntry.fields.rightSection,
      formFields: [
        {
          label: "First Name",
          fieldId: "firstName",
          fieldType: "Text",
          placeholder: "Enter first name",
          required: true,
          column: 2,
          width: "full",
          options: ["opt1", "opt2"],
          order: 3,
          helperText: "Help text",
        },
        {
          label: "Last Name",
          fieldId: "last name",
          fieldType: "text",
          placeholder: undefined,
          required: false,
          column: 1,
          width: "half",
          options: [],
          order: 0,
          helperText: "",
        },
      ],
    });
  });

  it("uses provided locale and falls back for non-string fields and missing formFields", async () => {
    const responseEntry = {
      fields: {
        title: 123,
        slug: null,
        description: undefined,
        backendApi: { url: "x" },
        rightSection: undefined,
      },
    };

    getEntries.mockResolvedValue({ items: [responseEntry] });

    const result = await getFormBySlug("some-slug", "es-US");

    expect(getEntries).toHaveBeenCalledWith(
      expect.objectContaining({ locale: "es-US" }),
    );

    expect(result).toEqual({
      title: "",
      slug: "",
      description: undefined,
      backendApi: undefined,
      rightSection: null,
      formFields: [],
    });
  });

  it("returns null when no form entries are found", async () => {
    getEntries.mockResolvedValue({ items: [] });

    const result = await getFormBySlug("missing-form");

    expect(result).toBeNull();
  });
});
