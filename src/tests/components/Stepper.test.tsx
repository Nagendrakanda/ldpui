import React from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import { Stepper } from "@/components/common/Stepper";

jest.mock("@fortawesome/react-fontawesome", () => ({
  FontAwesomeIcon: (props: any) => <span data-testid="fa-icon" {...props} />,
}));

describe("Stepper", () => {
  const steps = [{ title: "Step 1" }, { title: "Step 2" }, { title: "Step 3" }];

  it("renders all steps and highlights active", () => {
    render(<Stepper steps={steps} currentStep={1} />);
    expect(screen.getByText("Step 1")).toBeInTheDocument();
    expect(screen.getByText("Step 2")).toBeInTheDocument();
    expect(screen.getByText("Step 3")).toBeInTheDocument();
    // Step 2 should be active
    const activeStep = screen.getByText("2").parentElement;
    expect(activeStep).toHaveClass("active");
  });

  it("calls onStepChange when clickable step is clicked", () => {
    const onStepChange = jest.fn();
    render(
      <Stepper steps={steps} currentStep={2} onStepChange={onStepChange} />,
    );

    const firstStepButton = screen.getByLabelText("Step 1: Step 1 - Completed");
    fireEvent.click(firstStepButton);

    expect(onStepChange).toHaveBeenCalledWith(0);
  });

  it("does not call onStepChange when clicking future step", () => {
    const onStepChange = jest.fn();
    render(
      <Stepper steps={steps} currentStep={0} onStepChange={onStepChange} />,
    );

    const secondStepButton = screen.getByLabelText("Step 2: Step 2");
    fireEvent.click(secondStepButton);

    expect(onStepChange).not.toHaveBeenCalled();
  });

  it("handles keyboard navigation with Enter and Space", () => {
    const onStepChange = jest.fn();
    render(
      <Stepper steps={steps} currentStep={1} onStepChange={onStepChange} />,
    );

    const firstStepButton = screen.getByLabelText("Step 1: Step 1 - Completed");

    // Space key
    fireEvent.keyDown(firstStepButton, { key: " " });
    // Enter key
    fireEvent.keyDown(firstStepButton, { key: "Enter" });

    expect(onStepChange).toHaveBeenCalledWith(0);
  });

  it("renders completed icon and connector line correctly", () => {
    render(<Stepper steps={steps} currentStep={2} />);

    // completed steps should render FontAwesomeIcon (mocked) instead of the step number
    const icons = screen.getAllByTestId("fa-icon");
    expect(icons.length).toBeGreaterThan(0);

    // last step should not render a connector line
    const allButtons = screen.getAllByRole("button");
    const lastButton = allButtons[allButtons.length - 1];
    const lines = lastButton.querySelectorAll(".stepper-line");
    expect(lines.length).toBe(0);
  });
});
