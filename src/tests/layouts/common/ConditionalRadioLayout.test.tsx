import React from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import ConditionalRadioLayout from "@/layouts/common/ConditionalRadioLayout";

jest.mock("@contentful/rich-text-react-renderer", () => ({
  documentToReactComponents: () => <span data-testid="rich-text">rich</span>,
}));

const makeForm = (fields: any) => ({
  sys: { id: fields.slug || fields.label || "form" },
  fields,
});

const makeSection = (id: string, theme: string, forms: any[]) => ({
  sys: { id },
  fields: {
    theme: [{ fields: { dynamicStyles: { questionTheme: theme } } }],
    forms,
  },
});

const makeStep = (sections: any[]) => ({
  title: "Step Title",
  description: "Step description",
  sections,
});

describe("ConditionalRadioLayout", () => {
  it("renders dropdown when trigger is No and selects option", () => {
    const handleChange = jest.fn();
    const closeDropdown = jest.fn();
    const toggleDropdown = jest.fn();

    const triggerForm = makeForm({
      slug: "trigger",
      label: "Do you need help?",
      fieldType: "Select",
      options: ["Yes", "No"],
    });
    const languageForm = makeForm({
      slug: "language",
      label: "Language",
      fieldType: "Select",
      options: ["English", "Spanish", "Other"],
    });

    const currentStep = makeStep([
      makeSection("s1", "radio-and-dropdown", [triggerForm, languageForm]),
    ]);

    render(
      <ConditionalRadioLayout
        currentStep={currentStep as any}
        formData={{ trigger: "No" }}
        handleChange={handleChange}
        openDropdowns={{ language: true }}
        toggleDropdown={toggleDropdown}
        closeDropdown={closeDropdown}
      />,
    );

    expect(screen.getByText("Language")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "English" }));

    expect(handleChange).toHaveBeenCalledWith("language", "English");
    expect(closeDropdown).toHaveBeenCalledWith("language");
  });

  it("does not render dropdown when trigger is Yes", () => {
    const triggerForm = makeForm({
      slug: "trigger",
      label: "Do you need help?",
      fieldType: "Select",
      options: ["Yes", "No"],
    });
    const languageForm = makeForm({
      slug: "language",
      label: "Language",
      fieldType: "Select",
      options: ["English", "Spanish", "Other"],
    });

    const currentStep = makeStep([
      makeSection("s1", "radio-and-dropdown", [triggerForm, languageForm]),
    ]);

    render(
      <ConditionalRadioLayout
        currentStep={currentStep as any}
        formData={{ trigger: "Yes" }}
        handleChange={jest.fn()}
        openDropdowns={{ language: true }}
        toggleDropdown={jest.fn()}
        closeDropdown={jest.fn()}
      />,
    );

    expect(screen.queryByText("Language")).toBeNull();
  });

  it("renders specify input and checkbox options when applicable", () => {
    const handleChange = jest.fn();

    const triggerForm = makeForm({
      slug: "trigger",
      label: "Do you need help?",
      fieldType: "Select",
      options: ["Yes", "No"],
    });
    const languageForm = makeForm({
      slug: "language",
      label: "Language",
      fieldType: "Select",
      options: ["English", "Spanish", "Other"],
    });
    const specifyForm = makeForm({
      slug: "specify",
      label: "Please specify",
      fieldType: "Text",
      required: true,
    });
    const checkboxForm = makeForm({
      slug: "readwrite",
      label: "Read or write",
      fieldType: "Select",
      options: ["Read", "Write"],
    });

    const currentStep = makeStep([
      makeSection("s1", "radio-and-dropdown", [
        triggerForm,
        languageForm,
        specifyForm,
        checkboxForm,
      ]),
    ]);

    render(
      <ConditionalRadioLayout
        currentStep={currentStep as any}
        formData={{ trigger: "No", language: "Other", readwrite: ["Read"] }}
        handleChange={handleChange}
        openDropdowns={{ language: false }}
        toggleDropdown={jest.fn()}
        closeDropdown={jest.fn()}
      />,
    );

    const specifyInput = screen.getByLabelText("Please specify");
    fireEvent.change(specifyInput, { target: { value: "detail" } });
    expect(handleChange).toHaveBeenCalledWith("specify", "detail");

    const writeCheckbox = screen.getByLabelText("Write");
    fireEvent.click(writeCheckbox);
    expect(handleChange).toHaveBeenCalledWith("readwrite", ["Read", "Write"]);
  });

  it("renders radio section and other input when 'Other' selected", () => {
    const handleChange = jest.fn();

    const radioForm = makeForm({
      slug: "race",
      label: "Race",
      fieldType: "Select",
      options: ["A", "Other"],
      placeholder: "Choose one",
    });
    const otherForm = makeForm({
      slug: "race-other",
      label: "Other race",
      fieldType: "Text",
    });

    const currentStep = makeStep([
      makeSection("s2", "radio", [radioForm, otherForm]),
    ]);

    render(
      <ConditionalRadioLayout
        currentStep={currentStep as any}
        formData={{ race: "Other", "race-other": "" }}
        handleChange={handleChange}
        openDropdowns={{}}
        toggleDropdown={jest.fn()}
        closeDropdown={jest.fn()}
      />,
    );

    expect(screen.getByLabelText("Other race")).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("Other race"), {
      target: { value: "detail" },
    });
    expect(handleChange).toHaveBeenCalledWith("race-other", "detail");
  });

  it("closes dropdown on outside click", () => {
    const closeDropdown = jest.fn();
    const triggerForm = makeForm({
      slug: "trigger",
      label: "Do you need help?",
      fieldType: "Select",
      options: ["Yes", "No"],
    });
    const languageForm = makeForm({
      slug: "language",
      label: "Language",
      fieldType: "Select",
      options: ["English", "Spanish", "Other"],
    });

    const currentStep = makeStep([
      makeSection("s1", "radio-and-dropdown", [triggerForm, languageForm]),
    ]);

    render(
      <ConditionalRadioLayout
        currentStep={currentStep as any}
        formData={{ trigger: "No" }}
        handleChange={jest.fn()}
        openDropdowns={{ language: true }}
        toggleDropdown={jest.fn()}
        closeDropdown={closeDropdown}
      />,
    );

    fireEvent.mouseDown(document.body);
    expect(closeDropdown).toHaveBeenCalledWith("language");
  });
});
