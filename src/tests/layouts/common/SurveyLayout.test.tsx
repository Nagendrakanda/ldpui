import React from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import SurveyLayout from "@/layouts/common/SurveyLayout";
import { UITexts } from "@/utils/constants";

jest.mock("@/components/common/RenderButton", () => ({
  __esModule: true,
  default: ({
    activeStep,
    stepsLength,
    continueButton,
    backButton,
    submitButton,
    handleNext,
    handleBack,
    handleSubmit,
  }: any) => (
    <div>
      {activeStep === 0 && continueButton && (
        <button type="button" onClick={handleNext}>
          {continueButton.fields.title}
        </button>
      )}
      {activeStep > 0 && activeStep < stepsLength - 1 && (
        <>
          {continueButton && (
            <button type="button" onClick={handleNext}>
              {continueButton.fields.title}
            </button>
          )}
          {backButton && (
            <button type="button" onClick={handleBack}>
              {backButton.fields.title}
            </button>
          )}
        </>
      )}
      {activeStep === stepsLength - 1 && (
        <>
          {submitButton && (
            <button type="button" onClick={handleSubmit}>
              {submitButton.fields.title}
            </button>
          )}
          {backButton && (
            <button type="button" onClick={handleBack}>
              {backButton.fields.title}
            </button>
          )}
        </>
      )}
      <span data-testid="step-indicator">
        {`Step ${activeStep + 1} of ${stepsLength}`}
      </span>
    </div>
  ),
}));

describe("SurveyLayout", () => {
  beforeEach(() => {
    jest.spyOn(globalThis, "alert").mockImplementation(() => {});
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  const makeForm = (slug: string, label: string, required = false) => ({
    fields: {
      slug,
      label,
      required,
      fieldType: UITexts.text,
      placeholder: "Enter value",
    },
  });

  const makeSection = (
    title: string,
    layout: string,
    forms: any[] = [],
    sections: any[] = [],
  ) => ({
    fields: {
      title,
      layout,
      forms,
      sections,
    },
  });

  it("shows no steps available when there are no sections", () => {
    const data: any = {
      sections: [],
      actions: [],
    };

    render(<SurveyLayout data={data} />);

    expect(screen.getByText(UITexts.noStepsAvailable)).toBeInTheDocument();
  });

  it("renders multi-step survey, validates steps, navigates and submits", async () => {
    const step1 = makeSection("Step 1", UITexts.sectionLayout25, [
      makeForm("field1", "Field 1", true),
    ]);

    const step2 = makeSection(
      "Step 2",
      UITexts.sectionLayout28,
      [],
      [
        {
          fields: {
            title: "Sub section",
            forms: [
              {
                fields: {
                  slug: "radio1",
                  label: "Radio question",
                  required: true,
                  fieldType: UITexts.radio,
                  options: ["Yes", "No"],
                },
              },
            ],
          },
        },
      ],
    );

    const data: any = {
      sections: [step1, step2],
      actions: [
        { fields: { slug: UITexts.backToPreviousPage, title: "Back" } },
        { fields: { slug: UITexts.continueToNextStep, title: "Continue" } },
        { fields: { slug: UITexts.submitButtonForSurvey, title: "Submit" } },
      ],
    };

    render(<SurveyLayout data={data} />);

    // Stepper is rendered for multi-step surveys
    expect(
      screen.getByRole("navigation", { name: UITexts.progressSteps }),
    ).toBeInTheDocument();

    const continueButton = screen.getByRole("button", { name: /Continue/i });

    // Causing a validation error on the first step
    const fieldInput = screen.getByPlaceholderText("Enter value");
    fireEvent.change(fieldInput, { target: { value: " bad" } });
    // Fixing the value makes the step valid
    fireEvent.change(fieldInput, { target: { value: "Good" } });

    // Move to second step
    fireEvent.click(continueButton);
    expect(screen.getAllByText("Step 2")[0]).toBeInTheDocument();

    const submitButton = screen.getByRole("button", { name: /Submit/i });
    const backButton = screen.getByRole("button", { name: /Back/i });

    // Back navigates to previous step from step 2
    fireEvent.click(backButton);
    expect(screen.getAllByText("Step 1")[0]).toBeInTheDocument();

    // Go forward again
    fireEvent.click(screen.getByRole("button", { name: /Continue/i }));
    expect(screen.getAllByText("Step 2")[0]).toBeInTheDocument();

    // Answer required radio question on the last step
    const yesOption = screen.getByLabelText("Yes");
    fireEvent.click(yesOption);

    // Submit resets back to first step
    fireEvent.click(submitButton);
    expect(screen.getByText("Step 1")).toBeInTheDocument();
  });

  it("shows warning for unknown layout type", () => {
    const unknownLayoutSection = makeSection("Unknown", "some-layout", []);

    const data: any = {
      sections: [unknownLayoutSection],
      actions: [],
    };

    render(<SurveyLayout data={data} />);

    expect(screen.getByText(/Unknown layout/)).toBeInTheDocument();
    expect(screen.getByText(/some-layout/)).toBeInTheDocument();
  });
});
