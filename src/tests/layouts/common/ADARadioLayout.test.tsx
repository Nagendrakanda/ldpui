import React from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import ADARadioLayout from "@/layouts/common/ADARadioLayout";
import { UITexts } from "@/utils/constants";

jest.mock("@contentful/rich-text-react-renderer", () => ({
  documentToReactComponents: (node: any) => (
    <span data-testid="rich-text">
      {typeof node === "string" ? node : "rich"}
    </span>
  ),
}));

const makeFormField = (overrides: Partial<any> = {}) => ({
  label: "Field Label",
  slug: "fieldSlug",
  fieldType: UITexts.text,
  required: true,
  helperText: "Help text",
  placeholder: "Enter text",
  options: ["Option A", "Option B", "Option C", "Option D"],
  ...overrides,
});

const makeForm = (fieldOverrides: Partial<any> = {}, order = 0) => ({
  fields: {
    order,
    ...makeFormField(fieldOverrides),
  },
});

const baseStep = {
  title: "Step Title",
  description: "Step Description",
  sections: [
    {
      fields: {
        title: "Section Title",
        subTitle: "Section Subtitle",
        forms: [makeForm()],
      },
    },
  ],
};

describe("ADARadioLayout", () => {
  it("renders step title, description, section title, subtitle and text field", () => {
    const handleChange = jest.fn();

    render(
      <ADARadioLayout
        currentStep={baseStep as any}
        formData={{ fieldSlug: "" }}
        handleChange={handleChange}
        renderButton={<button data-testid="render-btn">Next</button>}
      />,
    );

    expect(screen.getByText("Step Title")).toBeInTheDocument();
    expect(screen.getAllByTestId("rich-text")[0]).toBeInTheDocument();
    expect(screen.getByText("Section Title")).toBeInTheDocument();
    expect(screen.getAllByTestId("rich-text").length).toBeGreaterThanOrEqual(1);

    const input = screen.getByLabelText(/Field Label/) as HTMLInputElement;
    expect(input).toBeInTheDocument();
    expect(input.placeholder).toBe("Enter text");

    fireEvent.change(input, { target: { value: "hello" } });
    expect(handleChange).toHaveBeenCalledWith("fieldSlug", "hello");

    expect(screen.getByTestId("render-btn")).toBeInTheDocument();
  });

  it("renders textarea when fieldType is textarea", () => {
    const step = {
      ...baseStep,
      sections: [
        {
          fields: {
            title: "Section Title",
            forms: [makeForm({ fieldType: UITexts.textarea })],
          },
        },
      ],
    };

    render(
      <ADARadioLayout
        currentStep={step as any}
        formData={{ fieldSlug: "" }}
        handleChange={jest.fn()}
        renderButton={null}
      />,
    );

    const textarea = screen.getByLabelText(/Field Label/);
    expect(textarea.tagName).toBe("TEXTAREA");
  });

  it("renders radio group when fieldType is radio", () => {
    const step = {
      ...baseStep,
      sections: [
        {
          fields: {
            title: "Section Title",
            forms: [
              makeForm({ fieldType: UITexts.radio, options: ["Yes", "No"] }),
            ],
          },
        },
      ],
    };

    const handleChange = jest.fn();

    render(
      <ADARadioLayout
        currentStep={step as any}
        formData={{ fieldSlug: "Yes" }}
        handleChange={handleChange}
        renderButton={null}
      />,
    );

    const yesRadio = screen.getByLabelText("Yes") as HTMLInputElement;
    const noRadio = screen.getByLabelText("No") as HTMLInputElement;

    expect(yesRadio.checked).toBe(true);
    expect(noRadio.checked).toBe(false);

    fireEvent.click(noRadio);
    expect(handleChange).toHaveBeenCalledWith("fieldSlug", "No");
  });

  it("renders multi-select checkboxes when fieldType is multiSelect and toggles values", () => {
    const options = ["A", "B", "C", "D"]; // multi-select options
    const step = {
      ...baseStep,
      sections: [
        {
          fields: {
            title: "Section Title",
            forms: [makeForm({ fieldType: UITexts.multiSelect, options }, 1)],
          },
        },
      ],
    };

    const handleChange = jest.fn();

    render(
      <ADARadioLayout
        currentStep={step as any}
        formData={{ fieldSlug: ["A", "C"] }}
        handleChange={handleChange}
        renderButton={null}
      />,
    );

    const checkboxA = screen.getByLabelText("A") as HTMLInputElement;
    const checkboxB = screen.getByLabelText("B") as HTMLInputElement;

    expect(checkboxA.checked).toBe(true);
    expect(checkboxB.checked).toBe(false);

    fireEvent.click(checkboxB);
    expect(handleChange).toHaveBeenNthCalledWith(1, "fieldSlug", [
      "A",
      "C",
      "B",
    ]);

    fireEvent.click(checkboxA);
    expect(handleChange).toHaveBeenNthCalledWith(2, "fieldSlug", ["C"]);
  });

  it("renders select as radio group when select has 3 or fewer options", () => {
    const options = ["One", "Two", "Three"]; // 3 options -> radio rendering
    const step = {
      ...baseStep,
      sections: [
        {
          fields: {
            title: "Section Title",
            forms: [makeForm({ fieldType: UITexts.select, options }, 1)],
          },
        },
      ],
    };

    const handleChange = jest.fn();

    render(
      <ADARadioLayout
        currentStep={step as any}
        formData={{ fieldSlug: "Two" }}
        handleChange={handleChange}
        renderButton={null}
      />,
    );

    const oneRadio = screen.getByLabelText("One") as HTMLInputElement;
    const twoRadio = screen.getByLabelText("Two") as HTMLInputElement;

    expect(twoRadio.checked).toBe(true);
    expect(oneRadio.checked).toBe(false);

    fireEvent.click(oneRadio);
    expect(handleChange).toHaveBeenCalledWith("fieldSlug", "One");
  });

  it("handles missing sections and titles gracefully", () => {
    render(
      <ADARadioLayout
        currentStep={{ title: "Only Title" } as any}
        formData={{}}
        handleChange={jest.fn()}
        renderButton={null}
      />,
    );

    expect(screen.getByText("Only Title")).toBeInTheDocument();
  });
});
