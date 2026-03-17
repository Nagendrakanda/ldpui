import React from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import RenderButton from "@/components/common/RenderButton";

describe("RenderButton", () => {
  const continueButton = { fields: { title: "Continue" } };
  const backButton = { fields: { title: "Back" } };
  const submitButton = { fields: { title: "Submit" } };
  const handleNext = jest.fn();
  const handleBack = jest.fn();
  const handleSubmit = jest.fn();

  it("renders continue button on first step and calls handleNext", () => {
    render(
      <RenderButton
        activeStep={0}
        stepsLength={3}
        continueButton={continueButton}
        backButton={null}
        submitButton={null}
        handleNext={handleNext}
        handleBack={handleBack}
        handleSubmit={handleSubmit}
        isCurrentStepValid={true}
        isAllStepsValid={true}
      />,
    );
    fireEvent.click(screen.getByText("Continue"));
    expect(handleNext).toHaveBeenCalled();
  });

  it("renders continue and back buttons on middle step and calls handlers", () => {
    render(
      <RenderButton
        activeStep={1}
        stepsLength={3}
        continueButton={continueButton}
        backButton={backButton}
        submitButton={null}
        handleNext={handleNext}
        handleBack={handleBack}
        handleSubmit={handleSubmit}
        isCurrentStepValid={true}
        isAllStepsValid={true}
      />,
    );
    fireEvent.click(screen.getByText("Continue"));
    expect(handleNext).toHaveBeenCalled();
    fireEvent.click(screen.getByText("Back"));
    expect(handleBack).toHaveBeenCalled();
  });

  it("renders submit and back buttons on last step and calls handlers", () => {
    render(
      <RenderButton
        activeStep={2}
        stepsLength={3}
        continueButton={null}
        backButton={backButton}
        submitButton={submitButton}
        handleNext={handleNext}
        handleBack={handleBack}
        handleSubmit={handleSubmit}
        isCurrentStepValid={true}
        isAllStepsValid={true}
      />,
    );
    fireEvent.click(screen.getByText("Submit"));
    expect(handleSubmit).toHaveBeenCalled();
    fireEvent.click(screen.getByText("Back"));
    expect(handleBack).toHaveBeenCalled();
  });

  it("disables continue button on first step when current step is invalid and uses fallback title", () => {
    const buttonWithoutTitle = { fields: { title: undefined } } as any;
    render(
      <RenderButton
        activeStep={0}
        stepsLength={3}
        continueButton={buttonWithoutTitle}
        backButton={null}
        submitButton={null}
        handleNext={handleNext}
        handleBack={handleBack}
        handleSubmit={handleSubmit}
        isCurrentStepValid={false}
        isAllStepsValid={true}
      />,
    );
    const btn = screen.getByRole("button");
    expect(btn).toBeDisabled();
    expect(btn).toHaveClass("disabled", "opacity-50");
    // falls back to UITexts.continue label
    expect(btn).toHaveTextContent(/continue/i);
  });

  it("disables submit button on last step when not all steps valid and uses fallback title", () => {
    const submitWithoutTitle = { fields: { title: undefined } } as any;
    render(
      <RenderButton
        activeStep={2}
        stepsLength={3}
        continueButton={null}
        backButton={backButton}
        submitButton={submitWithoutTitle}
        handleNext={handleNext}
        handleBack={handleBack}
        handleSubmit={handleSubmit}
        isCurrentStepValid={true}
        isAllStepsValid={false}
      />,
    );
    const submit = screen.getByRole("button", { name: /submit/i });
    expect(submit).toBeDisabled();
    expect(submit).toHaveClass("disabled", "opacity-50");
  });
});
