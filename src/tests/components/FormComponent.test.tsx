import React from "react";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import FormComponent from "@/components/FormComponent";

jest.mock("@/services/formSubmit.service", () => ({
  callSubmitAPI: jest.fn().mockResolvedValue({ success: true, message: "ok" }),
}));

// Mocks
jest.mock("@/components/InputField", () => (props: any) => (
  <input
    data-testid="input-field"
    value={props.value}
    onChange={(e) => props.onChange(e.target.value, "")}
  />
));

// Default mock for most tests
jest.mock("@contentful/rich-text-react-renderer", () => ({
  documentToReactComponents: (node: any) => (
    <span data-testid="rich">RICH:{JSON.stringify(node)}</span>
  ),
}));
jest.mock("next/image", () => ({
  __esModule: true,
  default: (props: any) => {
    const { fill, ...rest } = props;
    return <img {...rest} alt={props.alt} />;
  },
}));
jest.mock("next/link", () => ({
  __esModule: true,
  default: (props: any) => <a href={props.href}>{props.children}</a>,
}));
jest.mock("@/utils/commonHelper", () => ({
  getColSize: (w: string) => "col-12",
  getTodayDate: () => "2024-01-01",
  getDeviceType: () => "Desktop",
  getSourceChannel: () => "Web",
  isFormValid: (section: any, data: any, errors: any) => {
    // valid if no errors and all required fields present
    if (Object.keys(errors).length > 0) return false;
    if (!section.forms) return true;
    for (const f of section.forms) {
      if (
        f.fields.required &&
        !data[f.fields.label.replaceAll(/\s+/g, "_").toLowerCase()]
      )
        return false;
    }
    return true;
  },
  toSnakeCase: (label: string) => label.replaceAll(/\s+/g, "_").toLowerCase(),
}));

jest.mock("@/utils/constants", () => ({
  SIZE: { twentyFive: 25 },
  UITexts: {
    Date: "Date",
    todaysDate: "todays-date",
    requiredError: "Required",
    formSubmitFailureText: "Submission failed",
    noopenerNoreferrer: "noopener noreferrer",
    embeddedEntryInline: "embedded-entry-inline",
  },
  CONTENTFUL_ENDPOINTS: {
    postForm: "/api/submitForm",
  },
}));

function makeField(overrides = {}) {
  return {
    sys: { id: "id1" },
    fields: {
      label: "Test Field",
      fieldType: "text",
      required: false,
      order: 1,
      ...overrides,
    },
  };
}
function makeDateField() {
  return {
    sys: { id: "id2" },
    fields: {
      label: "Date Field",
      fieldType: "Date",
      helperText: "todays-date",
      required: true,
      order: 2,
    },
  };
}
function makeFormSection(overrides = {}) {
  return {
    title: "Form Title",
    subTitle: { nodeType: "paragraph", content: [{ value: "Sub" }] },
    description: { nodeType: "paragraph", content: [{ value: "Desc" }] },
    secondaryContent: {
      nodeType: "paragraph",
      content: [{ value: "Secondary" }],
    },
    forms: [makeField(), makeDateField()],
    actions: [{ fields: { title: "Submit" } }, { fields: { title: "Reset" } }],
    cards: [
      {
        fields: {
          actions: [
            { fields: { title: "ReviewSubmit" } },
            { fields: { title: "ReviewCancel" } },
          ],
        },
      },
    ],
    ...overrides,
  };
}

describe("FormComponent full coverage", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });
  it("renders nothing if no formFields", () => {
    const data = JSON.parse(
      JSON.stringify({
        slug: "form-slug",
        sections: [{ fields: { ...makeFormSection(), forms: [] } }],
      }),
    );
    const { container } = render(<FormComponent data={data} />);
    expect(container.firstChild).toBeNull();
  });

  it("renders all fields, headings, description, secondary content", () => {
    const data = JSON.parse(
      JSON.stringify({
        slug: "form-slug",
        sections: [{ fields: { ...makeFormSection() } }],
      }),
    );
    render(<FormComponent data={data} />);
    expect(screen.getByText("Form Title")).toBeInTheDocument();
    expect(screen.getAllByTestId("rich").length).toBeGreaterThanOrEqual(3);
    expect(screen.getAllByTestId("input-field").length).toBeGreaterThanOrEqual(
      1,
    );
    expect(screen.getByRole("button", { name: "Submit" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Reset" })).toBeInTheDocument();
  });

  it("handles field change and validation", () => {
    const data = JSON.parse(
      JSON.stringify({
        slug: "form-slug",
        sections: [{ fields: { ...makeFormSection() } }],
      }),
    );
    render(<FormComponent data={data} />);
    const input = screen.getAllByTestId("input-field")[0];
    fireEvent.change(input, { target: { value: "Hello" } });
    expect(input).toHaveValue("Hello");
  });

  it("handles reset", () => {
    const data = JSON.parse(
      JSON.stringify({
        slug: "form-slug",
        sections: [{ fields: { ...makeFormSection() } }],
      }),
    );
    render(<FormComponent data={data} />);
    fireEvent.click(screen.getByRole("button", { name: "Reset" }));
    const input = screen.getAllByTestId("input-field")[0];
    expect(input).toHaveValue("");
  });

  it("handles today date field logic", () => {
    const data = JSON.parse(
      JSON.stringify({
        slug: "form-slug",
        sections: [
          {
            fields: {
              ...makeFormSection(),
              cards: [
                { fields: { title: "Success", content: { nodeType: "doc" } } },
              ],
              forms: [makeDateField()],
            },
          },
        ],
      }),
    );
    render(<FormComponent data={data} />);
    // The readOnly input for the date field should exist, even if value is empty
    const dateLabel = screen.getByText("Date Field");
    const dateInput = dateLabel.parentElement?.querySelector("input");
    expect(dateInput).toBeInTheDocument();
    expect(dateInput).toHaveAttribute("readOnly");
  });

  it("handles submit with errors (required field missing)", () => {
    const data = JSON.parse(
      JSON.stringify({
        slug: "form-slug",
        sections: [
          {
            fields: {
              ...makeFormSection(),
              cards: [
                { fields: { title: "Success", content: { nodeType: "doc" } } },
              ],
              forms: [
                {
                  sys: { id: "id3" },
                  fields: {
                    label: "Required Field",
                    fieldType: "text",
                    required: true,
                    order: 1,
                  },
                },
              ],
            },
          },
        ],
      }),
    );
    render(<FormComponent data={data} />);

    const submitBtn = screen.getByRole("button", { name: "Submit" });
    // With a required field empty, the submit button should be disabled
    expect(submitBtn).toBeDisabled();
  });

  it("calls onRequestReview instead of submitting when review is enabled", async () => {
    const onRequestReview = jest.fn();
    const data = JSON.parse(
      JSON.stringify({
        slug: "form-slug",
        sections: [
          {
            fields: makeFormSection({
              // Only non-required fields so validation passes without user input
              forms: [makeField()],
            }),
          },
        ],
      }),
    );

    const { callSubmitAPI } = require("@/services/formSubmit.service") as {
      callSubmitAPI: jest.Mock;
    };
    render(<FormComponent data={data} onRequestReview={onRequestReview} />);

    const submitBtn = screen.getByRole("button", { name: "Submit" });
    await waitFor(() => {
      expect(submitBtn).not.toBeDisabled();
    });

    fireEvent.click(submitBtn);

    expect(onRequestReview).toHaveBeenCalledTimes(1);
    expect(callSubmitAPI).not.toHaveBeenCalled();
  });

  it("submits successfully, calls callSubmitAPI and onFinalSubmit, and uses custom api url", async () => {
    const onFinalSubmit = jest.fn();
    const data = JSON.parse(
      JSON.stringify({
        slug: "form-slug",
        sections: [
          {
            fields: {
              ...makeFormSection({
                cards: [
                  {
                    fields: {
                      title: "Form submitted successfully!",
                      content: {
                        nodeType: "paragraph",
                        content: [{ value: "Success body" }],
                      },
                    },
                  },
                ],
                forms: [
                  {
                    sys: { id: "id-required" },
                    fields: {
                      label: "Required Field",
                      fieldType: "text",
                      required: true,
                      order: 1,
                    },
                  },
                  makeDateField(),
                ],
                actions: [
                  {
                    fields: {
                      title: "Submit",
                      link: [
                        {
                          fields: {
                            url: "/api/custom-submit",
                          },
                        },
                      ],
                    },
                  },
                  { fields: { title: "Reset" } },
                ],
              }),
            },
          },
        ],
      }),
    );

    const { callSubmitAPI } = require("@/services/formSubmit.service") as {
      callSubmitAPI: jest.Mock;
    };

    render(<FormComponent data={data} onFinalSubmit={onFinalSubmit} />);

    const input = screen.getAllByTestId("input-field")[0];
    fireEvent.change(input, { target: { value: "Hello" } });

    const submitBtn = screen.getByRole("button", { name: "Submit" });
    await waitFor(() => {
      expect(submitBtn).not.toBeDisabled();
    });

    fireEvent.click(screen.getByRole("button", { name: "Submit" }));

    // Wait for async submitFinal to complete
    await screen.findByText("Form submitted successfully!");

    expect(callSubmitAPI).toHaveBeenCalledTimes(1);
    const payload = callSubmitAPI.mock.calls[0][0];
    expect(payload.apiurl).toBe("/api/custom-submit");
    expect(onFinalSubmit).toHaveBeenCalledTimes(1);
  });

  it("shows API error message when submission fails", async () => {
    const data = JSON.parse(
      JSON.stringify({
        slug: "form-slug",
        sections: [
          {
            fields: {
              ...makeFormSection(),
            },
          },
        ],
      }),
    );

    const { callSubmitAPI } = require("@/services/formSubmit.service") as {
      callSubmitAPI: jest.Mock;
    };
    callSubmitAPI.mockRejectedValueOnce(new Error("Server down"));

    render(<FormComponent data={data} />);

    const input = screen.getAllByTestId("input-field")[0];
    fireEvent.change(input, { target: { value: "Hello" } });

    fireEvent.click(screen.getByRole("button", { name: "Submit" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Server down");
  });

  it("uses fallback error text when submission throws non-Error", async () => {
    const data = JSON.parse(
      JSON.stringify({
        slug: "form-slug",
        sections: [
          {
            fields: {
              ...makeFormSection(),
            },
          },
        ],
      }),
    );

    const { callSubmitAPI } = require("@/services/formSubmit.service") as {
      callSubmitAPI: jest.Mock;
    };
    callSubmitAPI.mockRejectedValueOnce("string-error");

    render(<FormComponent data={data} />);

    const input = screen.getAllByTestId("input-field")[0];
    fireEvent.change(input, { target: { value: "Hello" } });

    fireEvent.click(screen.getByRole("button", { name: "Submit" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Submission failed",
    );
  });
});
