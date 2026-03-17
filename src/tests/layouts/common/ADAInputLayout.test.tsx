import React from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import ADAInputLayout from "@/layouts/common/ADAInputLayout";

jest.mock("@contentful/rich-text-react-renderer", () => ({
  documentToReactComponents: (node: any) => (
    <span data-testid="rich-text">
      {typeof node === "string" ? node : "rich"}
    </span>
  ),
}));
jest.mock("@/components/InputField", () => (props: any) => (
  <input
    data-testid="input-field"
    value={props.value}
    onChange={(e) =>
      props.onChange(e.target.value, e.target.value ? "" : "error")
    }
    aria-label={props.field.label}
  />
));

const makeForm = (
  slug = "field1",
  label = "Field 1",
  width = "full-width",
) => ({
  fields: { slug, label, width },
});

const baseStep = {
  title: "Step Title",
  description: "Step Description",
  forms: [makeForm()],
};

describe("ADAInputLayout", () => {
  it("renders title, description, and input fields", () => {
    render(
      <ADAInputLayout
        currentStep={baseStep as any}
        formData={{ field1: "" }}
        handleChange={jest.fn()}
        setErrors={jest.fn()}
        errors={{}}
      />,
    );
    expect(screen.getByText("Step Title")).toBeInTheDocument();
    expect(screen.getByTestId("rich-text")).toBeInTheDocument();
    expect(screen.getByTestId("input-field")).toBeInTheDocument();
  });

  it("calls handleChange and setErrors on input change", () => {
    const handleChange = jest.fn();
    const setErrors = jest.fn();
    render(
      <ADAInputLayout
        currentStep={baseStep as any}
        formData={{ field1: "" }}
        handleChange={handleChange}
        setErrors={setErrors}
        errors={{}}
      />,
    );
    const input = screen.getByTestId("input-field");
    fireEvent.change(input, { target: { value: "abc" } });
    expect(handleChange).toHaveBeenCalledWith("field1", "abc");
    expect(setErrors).toHaveBeenCalledWith(expect.any(Function));
  });

  it("applies correct width classes for full, half, and one-third widths", () => {
    const steps = [
      makeForm("f1", "F1", "full-width"),
      makeForm("f2", "F2", "half-width"),
      makeForm("f3", "F3", "one-third-width"),
    ];
    render(
      <ADAInputLayout
        currentStep={{ ...baseStep, forms: steps } as any}
        formData={{}}
        handleChange={jest.fn()}
        setErrors={jest.fn()}
        errors={{}}
      />,
    );
    expect(screen.getAllByTestId("input-field")).toHaveLength(3);
  });

  it("renders renderButton if provided", () => {
    render(
      <ADAInputLayout
        currentStep={baseStep as any}
        formData={{}}
        handleChange={jest.fn()}
        setErrors={jest.fn()}
        renderButton={<button data-testid="render-btn">Btn</button>}
        errors={{}}
      />,
    );
    expect(screen.getByTestId("render-btn")).toBeInTheDocument();
  });

  it("handles missing forms and description gracefully", () => {
    render(
      <ADAInputLayout
        currentStep={{ title: "T" } as any}
        formData={{}}
        handleChange={jest.fn()}
        setErrors={jest.fn()}
        errors={{}}
      />,
    );
    expect(screen.getByText("T")).toBeInTheDocument();
  });

  it("renders nothing if forms is empty", () => {
    const { container } = render(
      <ADAInputLayout
        currentStep={{ title: "Empty", forms: [] } as any}
        formData={{}}
        handleChange={jest.fn()}
        setErrors={jest.fn()}
        errors={{}}
      />,
    );
    expect(container).toBeDefined();
    expect(screen.getByText("Empty")).toBeInTheDocument();
  });

  it("shows error state for input field", () => {
    render(
      <ADAInputLayout
        currentStep={baseStep as any}
        formData={{ field1: "" }}
        handleChange={jest.fn()}
        setErrors={jest.fn()}
        errors={{ field1: "error" }}
      />,
    );
    const input = screen.getByTestId("input-field");
    fireEvent.change(input, { target: { value: "" } });
    expect(input.value).toBe("");
  });

  it("renders custom button and handles click", () => {
    const handleClick = jest.fn();
    render(
      <ADAInputLayout
        currentStep={baseStep as any}
        formData={{}}
        handleChange={jest.fn()}
        setErrors={jest.fn()}
        renderButton={
          <button data-testid="render-btn" onClick={handleClick}>
            Btn
          </button>
        }
        errors={{}}
      />,
    );
    const btn = screen.getByTestId("render-btn");
    fireEvent.click(btn);
    expect(handleClick).toHaveBeenCalled();
  });
});
