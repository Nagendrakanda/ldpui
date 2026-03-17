import React from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import RadioAndDropdownLayout from "@/layouts/common/RadioAndDropdownLayout";

jest.mock("@contentful/rich-text-react-renderer", () => ({
  documentToReactComponents: (node: any) => (
    <span data-testid="rich-text">
      {typeof node === "string" ? node : "rich"}
    </span>
  ),
}));

const makeForm = (fields: any) => ({ fields });

const baseStep: any = {
  title: "Step Title",
  description: "Step Description",
  forms: [],
};

describe("RadioAndDropdownLayout", () => {
  it("renders title, description, and binary radio options and handles change", () => {
    const handleChange = jest.fn();

    const yesNoForm = makeForm({
      slug: "binaryField",
      label: "Binary question",
      fieldType: "Select",
      options: ["Yes", "No"],
      placeholder: "Please choose one",
      required: true,
    });

    const step = {
      ...baseStep,
      forms: [yesNoForm],
    };

    const { container } = render(
      <RadioAndDropdownLayout
        currentStep={step}
        formData={{ binaryField: "" }}
        handleChange={handleChange}
        renderButton={null}
      />,
    );

    expect(screen.getByText("Step Title")).toBeInTheDocument();
    expect(screen.getByTestId("rich-text")).toBeInTheDocument();
    expect(screen.getByText("Please choose one")).toBeInTheDocument();

    const yesRadio = screen.getByLabelText("Yes") as HTMLInputElement;
    const noRadio = screen.getByLabelText("No") as HTMLInputElement;

    expect(yesRadio.checked).toBe(false);
    expect(noRadio.checked).toBe(false);

    fireEvent.click(yesRadio);
    expect(handleChange).toHaveBeenCalledWith("binaryField", "Yes");

    // Required hidden input rendered for accessibility
    const hiddenRequired = container.querySelector(
      'input[type="hidden"][aria-required="true"]',
    );
    expect(hiddenRequired).not.toBeNull();
  });

  it("renders nested radio options when secondary choice is selected and handles nested changes", () => {
    const handleChange = jest.fn();

    const primaryForm = makeForm({
      slug: "primary",
      label: "Primary choice",
      fieldType: "Select",
      options: ["Option A", "Option B"],
      placeholder: "Choose primary option",
      required: true,
    });

    const nestedForm = makeForm({
      slug: "nested",
      label: "Additional options",
      fieldType: "Select",
      options: ["Nested 1", "Nested 2", "Nested 3"],
      required: true,
    });

    const step = {
      ...baseStep,
      forms: [primaryForm, nestedForm],
    };

    render(
      <RadioAndDropdownLayout
        currentStep={step}
        formData={{ primary: "Option B", nested: "Nested 2" }}
        handleChange={handleChange}
        renderButton={null}
      />,
    );

    // Nested section is shown when secondary option is selected
    expect(
      screen.getByLabelText(/Additional options for Option B/),
    ).toBeInTheDocument();

    const nested1Radio = screen.getAllByLabelText(
      "Nested 1",
    )[0] as HTMLInputElement;
    const nested2Radio = screen.getAllByLabelText(
      "Nested 2",
    )[0] as HTMLInputElement;

    expect(nested2Radio.checked).toBe(true);
    expect(nested1Radio.checked).toBe(false);

    fireEvent.click(nested1Radio);
    expect(handleChange).toHaveBeenCalledWith("nested", "Nested 1");
  });

  it("renders confirmation checkbox for single-option select and toggles value", () => {
    const handleChange = jest.fn();

    const confirmForm = makeForm({
      slug: "confirm",
      label: "Confirm",
      fieldType: "Select",
      options: ["I agree"],
      placeholder: "You must agree to continue",
      required: true,
    });

    const step = {
      ...baseStep,
      forms: [confirmForm],
    };

    render(
      <RadioAndDropdownLayout
        currentStep={step}
        formData={{ confirm: "" }}
        handleChange={handleChange}
        renderButton={null}
      />,
    );

    const checkbox = screen.getByLabelText("I agree") as HTMLInputElement;
    expect(checkbox.checked).toBe(false);

    // Helper text from placeholder
    expect(screen.getByText("You must agree to continue")).toBeInTheDocument();

    fireEvent.click(checkbox);
    expect(handleChange).toHaveBeenCalledWith("confirm", true);
  });

  it("handles unsupported field types and missing forms/description gracefully and renders button", () => {
    const handleChange = jest.fn();

    const unsupportedForm = makeForm({
      slug: "other",
      label: "Other field",
      fieldType: "Text",
      options: ["X", "Y"],
    });

    const step = {
      title: "Only Title",
      forms: [unsupportedForm],
    } as any;

    render(
      <RadioAndDropdownLayout
        currentStep={step}
        formData={{}}
        handleChange={handleChange}
        renderButton={<button data-testid="next-btn">Next</button>}
      />,
    );

    expect(screen.getByText("Only Title")).toBeInTheDocument();
    expect(screen.getByTestId("next-btn")).toBeInTheDocument();
    // No radios or checkboxes should be rendered for unsupported type
    expect(screen.queryByRole("radio")).toBeNull();
    expect(screen.queryByRole("checkbox")).toBeNull();
  });
});
