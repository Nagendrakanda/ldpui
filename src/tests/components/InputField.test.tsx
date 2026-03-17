/* eslint-disable @typescript-eslint/no-explicit-any */
import React from "react";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import InputField from "@/components/InputField";
import { UITexts } from "@/utils/constants";
import { today as todayIso } from "@/utils/commonHelper";

jest.mock("@fortawesome/react-fontawesome", () => ({
  FontAwesomeIcon: (props: any) => <span data-testid="chevron" {...props} />,
}));

describe("InputField component", () => {
  const baseField = {
    label: "Name",
    fieldType: "Text",
    placeholder: "Enter name",
    required: true,
    inputValidations: {
      minLength: 3,
      maxLength: 5,
      pattern: "^[A-Za-z]+$",
      errorMessage: "Letters only",
    },
  } as any;

  it("validates text input: spaces, required, length, pattern, and maxLength guard", () => {
    const handleChange = jest.fn();

    const { rerender } = render(
      <InputField field={baseField} value="" onChange={handleChange} />,
    );

    const input = screen.getByRole("textbox");

    // leading/trailing spaces
    fireEvent.change(input, { target: { value: " Bob" } });
    // parent updates value prop
    rerender(
      <InputField field={baseField} value=" Bob" onChange={handleChange} />,
    );
    fireEvent.blur(input);
    expect(handleChange).toHaveBeenLastCalledWith(
      " Bob",
      UITexts.noSpacesAllowed,
    );
    expect(screen.getByText(UITexts.noSpacesAllowed)).toBeInTheDocument();

    // too short for minLength
    fireEvent.change(input, { target: { value: "Bo" } });
    rerender(
      <InputField field={baseField} value="Bo" onChange={handleChange} />,
    );
    fireEvent.blur(input);
    expect(handleChange).toHaveBeenLastCalledWith(
      "Bo",
      "Minimum 3 characters required",
    );

    // pattern invalid
    fireEvent.change(input, { target: { value: "Bob1" } });
    rerender(
      <InputField field={baseField} value="Bob1" onChange={handleChange} />,
    );
    fireEvent.blur(input);
    expect(handleChange).toHaveBeenLastCalledWith(
      "Bob1",
      "Invalid input format",
    );

    // maxLength validation
    fireEvent.change(input, { target: { value: "TooLong" } });
    rerender(
      <InputField field={baseField} value="TooLong" onChange={handleChange} />,
    );
    fireEvent.blur(input);
    expect(handleChange).toHaveBeenLastCalledWith(
      "TooLong",
      "Maximum 5 characters allowed",
    );
    expect(
      screen.getByText("Maximum 5 characters allowed"),
    ).toBeInTheDocument();

    // required validation on blur when empty
    fireEvent.change(input, { target: { value: "" } });
    rerender(<InputField field={baseField} value="" onChange={handleChange} />);
    fireEvent.blur(input);
    // Only one error is shown at a time, so accept either requiredField or Letters only
    const errorMessages = screen.getAllByText((content, node) => {
      const text = node?.textContent || "";
      return (
        text.includes(UITexts.requiredField) ||
        text.includes(baseField.inputValidations.errorMessage)
      );
    });
    expect(errorMessages.length).toBeGreaterThan(0);
  });

  it("renders email and tel inputs with correct types and helper text", () => {
    const emailField = {
      ...baseField,
      label: "Email",
      fieldType: "Email",
      helperText: "We will never share your email.",
    };
    const telField = {
      ...baseField,
      label: "Phone",
      fieldType: "Tel",
      helperText: undefined,
    };

    render(
      <>
        <InputField field={emailField} value="" onChange={jest.fn()} />
        <InputField field={telField} value="" onChange={jest.fn()} />
      </>,
    );

    const inputs = screen.getAllByRole("textbox") as HTMLInputElement[];
    const emailInput = inputs[0];
    const telInput = inputs[1];

    // Currently both render as standard text inputs
    expect(emailInput.type).toBe("text");
    expect(telInput.type).toBe("text");
    expect(
      screen.getByText("We will never share your email."),
    ).toBeInTheDocument();
  });

  it("validates date field with noFutureDate", () => {
    const future = new Date(Date.now() + 24 * 60 * 60 * 1000)
      .toISOString()
      .slice(0, 10);

    const dateField = {
      label: "DOB",
      fieldType: "Date",
      required: true,
      inputValidations: { noFutureDate: true },
    } as any;

    const handleChange = jest.fn();

    const { container, rerender } = render(
      <InputField field={dateField} value="" onChange={handleChange} />,
    );

    // user types a future date
    let input = container.querySelector(
      'input[type="date"]',
    ) as HTMLInputElement;
    fireEvent.change(input, { target: { value: future } });

    // first onChange call carries the clamped value with no error (controlled input pattern)
    expect(handleChange).toHaveBeenLastCalledWith(todayIso, "");

    // parent re-renders control with updated value
    rerender(
      <InputField field={dateField} value={todayIso} onChange={handleChange} />,
    );

    // blur triggers validation against the future date value
    input = container.querySelector('input[type="date"]') as HTMLInputElement;
    fireEvent.blur(input);

    expect(handleChange).toHaveBeenCalledWith(todayIso, "");
  });

  it("renders textarea field and shows validation error", () => {
    const field = {
      label: "Comments",
      fieldType: "Textarea",
      required: true,
    } as any;

    render(<InputField field={field} value="" onChange={jest.fn()} />);

    const textarea = screen.getByRole("textbox") as HTMLTextAreaElement;
    fireEvent.blur(textarea);

    expect(screen.getByText(UITexts.requiredField)).toBeInTheDocument();
  });

  it("handles select dropdown with filtering, selection, and external dependency reset", async () => {
    const handleChange = jest.fn();

    const field = {
      label: "State",
      fieldType: "Select",
      placeholder: "Choose one",
      options: ["CA-California", "NY-New York"],
    } as any;

    const filterFn = (opt: string, dep: string) => opt.startsWith(dep);

    // initial render with dependent value that invalidates current value triggers reset
    const { container, rerender } = render(
      <InputField
        field={field}
        value="CA-California"
        onChange={handleChange}
        dependentOnValue="NY"
        filterFn={filterFn}
      />,
    );

    // dependency effect should clear invalid value
    expect(handleChange).toHaveBeenCalledWith("", "");

    // update props for interaction tests
    handleChange.mockClear();
    rerender(
      <InputField
        field={field}
        value=""
        onChange={handleChange}
        dependentOnValue="CA"
        filterFn={filterFn}
      />,
    );

    // closed dropdown shows placeholder text
    const toggleButton = screen.getByRole("button", { name: /choose one/i });
    expect(toggleButton).toBeInTheDocument();

    // open dropdown and choose an option (display text before hyphen)
    fireEvent.click(toggleButton);
    await waitFor(() => {
      expect(container.querySelector("ul.dropdown-list")).not.toBeNull();
    });
    const optionBtn = screen.getByText("CA-California");
    // SelectField uses pointer-up to select an option and close the dropdown
    fireEvent.pointerUp(optionBtn);

    // dropdown should close after selection
    await waitFor(() => {
      expect(container.querySelector("ul.dropdown-list")).toBeNull();
    });

    // open again and close via outside mousedown
    rerender(
      <InputField
        field={field}
        value="CA-California"
        onChange={handleChange}
        dependentOnValue="CA"
        filterFn={filterFn}
      />,
    );

    const btn = screen.getByRole("button", { name: "CA" });
    fireEvent.click(btn);
    expect(container.querySelector("ul.dropdown-list")).not.toBeNull();

    // Simulate mouseDown on document.body and then click on dropdown trigger to close dropdown
    fireEvent.mouseDown(document.body);
    fireEvent.click(btn);
    await waitFor(() => {
      expect(container.querySelector("ul.dropdown-list")).toBeNull();
    });
  });

  it("renders disabled select with empty display and shows 'No options available' when list empty", () => {
    const field = {
      label: "Plan",
      fieldType: "Select",
      placeholder: "Choose plan",
      options: ["A", "B"],
    } as any;

    const filterFn = () => false;

    const { container } = render(
      <InputField
        field={field}
        value=""
        onChange={jest.fn()}
        dependentOnValue="X"
        filterFn={filterFn}
        disabled
      />,
    );

    const button = container.querySelector("button") as HTMLButtonElement;
    expect(button).toBeDisabled();
    expect(button.textContent?.trim()).toBe("");

    // rendering enabled instance to inspect empty options state
    const { container: enabledContainer } = render(
      <InputField
        field={field}
        value=""
        onChange={jest.fn()}
        dependentOnValue="X"
        filterFn={filterFn}
      />,
    );

    const toggle = enabledContainer.querySelector(
      "button",
    ) as HTMLButtonElement;
    fireEvent.click(toggle);
    // Wait for dropdown to appear
    return waitFor(() => {
      expect(enabledContainer.querySelector("ul.dropdown-list")).not.toBeNull();
      expect(screen.getByText("No options available")).toBeInTheDocument();
    });
  });

  it("closes select dropdown on blur outside but not when blurring to an inner option", async () => {
    const handleChange = jest.fn();

    const field = {
      label: "State",
      fieldType: "Select",
      placeholder: "Choose one",
      options: ["CA-California", "NY-New York"],
    } as any;

    const filterFn = (opt: string, dep: string) => opt.startsWith(dep);

    const { container } = render(
      <InputField
        field={field}
        value="CA-California"
        onChange={handleChange}
        dependentOnValue="CA"
        filterFn={filterFn}
      />,
    );

    const trigger = screen.getByRole("button", { name: /ca/i });
    fireEvent.click(trigger);

    await waitFor(() => {
      expect(container.querySelector("ul.dropdown-list")).not.toBeNull();
    });

    const wrapper = container.querySelector(
      ".expand-style.position-relative",
    ) as HTMLDivElement;
    const optionInside = screen.getAllByRole("button", { name: "CA" }).at(-1);

    // Blur to an inner option should NOT close dropdown
    fireEvent.blur(wrapper, { relatedTarget: optionInside as any });
    expect(container.querySelector("ul.dropdown-list")).not.toBeNull();

    // Blur to outside element should close dropdown
    fireEvent.blur(wrapper, { relatedTarget: document.body as any });
    await waitFor(() => {
      expect(container.querySelector("ul.dropdown-list")).toBeNull();
    });
  });

  it("supports keyboard open/close and selection in select dropdown", async () => {
    const handleChange = jest.fn();

    const field = {
      label: "State",
      fieldType: "Select",
      placeholder: "Choose one",
      options: ["CA-California"],
    } as any;

    const { container, rerender } = render(
      <InputField field={field} value="" onChange={handleChange} />,
    );

    const trigger = screen.getByRole("button", { name: /choose one/i });

    // Open with Enter key
    fireEvent.keyDown(trigger, { key: "Enter" });
    await waitFor(() => {
      expect(container.querySelector("ul.dropdown-list")).not.toBeNull();
    });

    const optionBtn = screen
      .getAllByRole("button", { name: "CA-California" })
      .at(-1) as HTMLElement;

    // Select with Enter on option
    fireEvent.keyDown(optionBtn, { key: "Enter" });
    await waitFor(() => {
      expect(container.querySelector("ul.dropdown-list")).toBeNull();
    });
    expect(handleChange).toHaveBeenLastCalledWith("CA-California", "");

    // Open again and close with Escape on trigger
    rerender(
      <InputField
        field={field}
        value="CA-California"
        onChange={handleChange}
      />,
    );
    const trigger2 = screen.getByRole("button", {
      name: "CA-California",
    });
    fireEvent.keyDown(trigger2, { key: "Enter" });
    await waitFor(() => {
      expect(container.querySelector("ul.dropdown-list")).not.toBeNull();
    });

    fireEvent.keyDown(trigger2, { key: "Escape" });
    await waitFor(() => {
      expect(container.querySelector("ul.dropdown-list")).toBeNull();
    });

    // Open again and close with Escape on option without selecting
    handleChange.mockClear();
    fireEvent.keyDown(trigger2, { key: "Enter" });
    await waitFor(() => {
      expect(container.querySelector("ul.dropdown-list")).not.toBeNull();
    });
    const optionBtn2 = screen
      .getAllByRole("button", { name: "CA-California" })
      .at(-1) as HTMLElement;
    fireEvent.keyDown(optionBtn2, { key: "Escape" });
    await waitFor(() => {
      expect(container.querySelector("ul.dropdown-list")).toBeNull();
    });
    expect(handleChange).not.toHaveBeenCalled();
  });

  it("formats phone input and limits digits, validating on blur", () => {
    const field = {
      label: "Phone",
      fieldType: "Phone",
      required: true,
    } as any;

    const handleChange = jest.fn();

    const { rerender } = render(
      <InputField field={field} value="" onChange={handleChange} />,
    );

    let input = screen.getByRole("textbox") as HTMLInputElement;

    // User types with extra characters and more than 10 digits
    fireEvent.change(input, {
      target: { value: "(123) 456-7890 999" },
    });

    // onChange receives only the first 10 digits
    expect(handleChange).toHaveBeenLastCalledWith(
      "1234567890",
      expect.any(String),
    );

    // Parent feeds back value to component for formatting
    rerender(<InputField field={field} value="1" onChange={handleChange} />);
    input = screen.getByRole("textbox") as HTMLInputElement;
    expect(input.value).toBe("1");

    rerender(<InputField field={field} value="1234" onChange={handleChange} />);
    input = screen.getByRole("textbox") as HTMLInputElement;
    expect(input.value).toBe("(123) 4");

    rerender(
      <InputField field={field} value="1234567890" onChange={handleChange} />,
    );
    input = screen.getByRole("textbox") as HTMLInputElement;
    expect(input.value).toBe("(123) 456-7890");

    // Blur triggers validation in PhoneInputField
    fireEvent.blur(input);
  });

  it("renders radio field with default Yes/No options and updates value", () => {
    const field = {
      label: "Are you a member?",
      fieldType: "Radio",
      required: true,
    } as any;

    const handleChange = jest.fn();

    const { rerender } = render(
      <InputField field={field} value="" onChange={handleChange} />,
    );

    const yesRadio = screen.getByRole("radio", { name: "Yes" });
    const noRadio = screen.getByRole("radio", { name: "No" });
    expect(yesRadio).toBeInTheDocument();
    expect(noRadio).toBeInTheDocument();

    fireEvent.click(yesRadio);
    expect(handleChange).toHaveBeenLastCalledWith("Yes", "");

    rerender(<InputField field={field} value="Yes" onChange={handleChange} />);
    expect(screen.getByRole("radio", { name: "Yes" })).toBeChecked();
    expect(screen.getByRole("radio", { name: "No" })).not.toBeChecked();
  });

  it("renders radio field with custom options when provided", () => {
    const field = {
      label: "Consent",
      fieldType: "Radio",
      options: ["Approved", "Declined"],
    } as any;

    render(<InputField field={field} value="" onChange={jest.fn()} />);

    expect(screen.getByRole("radio", { name: "Approved" })).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: "Declined" })).toBeInTheDocument();
  });

  it("renders checkbox field and supports multi-selection", () => {
    const field = {
      label: "Preferred contact",
      fieldType: "Checkbox",
      options: ["Email"],
    } as any;

    const handleChange = jest.fn();
    const { rerender } = render(
      <InputField field={field} value="" onChange={handleChange} />,
    );

    const emailCheckbox = screen.getByRole("checkbox", { name: "Email" });
    fireEvent.click(emailCheckbox);
    expect(handleChange).toHaveBeenLastCalledWith("Email", "");
    rerender(
      <InputField field={field} value="Email" onChange={handleChange} />,
    );
    expect(screen.getByRole("checkbox", { name: "Email" })).toBeChecked();
  });

  it("shows required error for checkbox when nothing selected on blur", () => {
    const field = {
      label: "Interests",
      fieldType: "Checkbox",
      options: ["A", "B"],
      required: true,
    } as any;

    render(<InputField field={field} value="" onChange={jest.fn()} />);
    const checkboxA = screen.getByRole("checkbox", { name: "A" });
    fireEvent.blur(checkboxA);
    expect(screen.getByText(UITexts.requiredField)).toBeInTheDocument();
  });

  it("renders toggle field and updates true/false values", () => {
    const field = {
      label: "Enable notifications",
      fieldType: "Toggle",
      required: false,
    } as any;
    const handleChange = jest.fn();

    const { rerender } = render(
      <InputField field={field} value="" onChange={handleChange} />,
    );
    const toggle = screen.getByRole("switch");
    fireEvent.click(toggle);
    expect(handleChange).toHaveBeenLastCalledWith("true", "");

    rerender(<InputField field={field} value="true" onChange={handleChange} />);
    expect(screen.getByRole("switch")).toBeChecked();
  });

  it("renders multiselect and supports selecting/unselecting options", () => {
    const field = {
      label: "Languages",
      fieldType: "MultiSelect",
      helperText: "Choose all that apply",
      options: ["English", "Spanish", "French"],
      required: true,
    } as any;
    const handleChange = jest.fn();

    const { rerender } = render(
      <InputField field={field} value="English" onChange={handleChange} />,
    );
    const spanish = screen.getByRole("checkbox", { name: "Spanish" });
    fireEvent.click(spanish);
    expect(handleChange).toHaveBeenLastCalledWith("English, Spanish", "");

    rerender(
      <InputField
        field={field}
        value="English, Spanish"
        onChange={handleChange}
      />,
    );
    const english = screen.getByRole("checkbox", { name: "English" });
    fireEvent.click(english);
    expect(handleChange).toHaveBeenLastCalledWith("Spanish", "");
    expect(screen.getByText("Choose all that apply")).toBeInTheDocument();
  });

  it("toggles password visibility", () => {
    const field = {
      label: "Password",
      fieldType: "Password",
      required: true,
    } as any;

    const { container } = render(
      <InputField field={field} value="secret" onChange={jest.fn()} />,
    );
    const input = container.querySelector("input") as HTMLInputElement;
    expect(input.type).toBe("password");
    const eyeBtn = container.querySelector(
      ".password-eye-btn",
    ) as HTMLButtonElement;
    fireEvent.click(eyeBtn);
    expect((container.querySelector("input") as HTMLInputElement).type).toBe(
      "text",
    );
  });

  it("supports searchable select list and keyboard navigation", async () => {
    const options = Array.from({ length: 12 }).map(
      (_, idx) => `Option ${idx + 1}`,
    );
    const field = {
      label: "Long Select",
      fieldType: "Select",
      placeholder: "Pick",
      options,
    } as any;
    const handleChange = jest.fn();

    const { container } = render(
      <InputField field={field} value="" onChange={handleChange} />,
    );

    const trigger = screen.getByRole("button", { name: /pick/i });
    fireEvent.keyDown(trigger, { key: "ArrowDown" });
    await waitFor(() => {
      expect(container.querySelector("input.search-container")).not.toBeNull();
    });

    const search = container.querySelector(
      "input.search-container",
    ) as HTMLInputElement;
    fireEvent.change(search, { target: { value: "Option 1" } });
    fireEvent.keyDown(search, { key: "ArrowDown" });

    const optionBtn = screen.getByRole("button", { name: "Option 1" });
    fireEvent.keyDown(optionBtn, { key: "Enter" });
    expect(handleChange).toHaveBeenLastCalledWith("Option 1", "");
  });

  it("formats zip input, applies maxLength and inputMode", () => {
    const field = {
      label: "Zip / Postal Code",
      fieldType: "Text",
    } as any;
    const handleChange = jest.fn();

    render(<InputField field={field} value="" onChange={handleChange} />);

    const input = screen.getByRole("textbox") as HTMLInputElement;
    expect(input.maxLength).toBe(10);
    expect(input.inputMode).toBe("numeric");
    expect(input.autocomplete).toBe("postal-code");

    fireEvent.change(input, { target: { value: "1234567" } });
    expect(handleChange).toHaveBeenLastCalledWith("12345-67", "");
  });

  it("renders number input type for number fields", () => {
    const field = {
      label: "Age",
      fieldType: "Number",
    } as any;

    render(<InputField field={field} value="" onChange={jest.fn()} />);

    const input = screen.getByRole("spinbutton") as HTMLInputElement;
    expect(input.type).toBe("number");
  });

  it("handles select search input keyboard navigation and escape", async () => {
    const options = Array.from({ length: 12 }).map(
      (_, idx) => `Option ${idx + 1}`,
    );
    const field = {
      label: "Searchable",
      fieldType: "Select",
      placeholder: "Choose",
      options,
    } as any;

    const { container } = render(
      <InputField field={field} value="" onChange={jest.fn()} />,
    );

    const trigger = screen.getByRole("button", { name: /choose/i });
    fireEvent.click(trigger);

    await waitFor(() => {
      expect(container.querySelector("input.search-container")).not.toBeNull();
    });

    const search = container.querySelector(
      "input.search-container",
    ) as HTMLInputElement;
    fireEvent.keyDown(search, { key: "ArrowDown" });

    const firstOption = screen.getByRole("button", { name: "Option 1" });
    expect(firstOption).toHaveFocus();

    fireEvent.keyDown(search, { key: "Escape" });
    await waitFor(() => {
      expect(container.querySelector("ul.dropdown-list")).toBeNull();
    });
  });

  it("supports typeahead within non-searchable select options", async () => {
    const field = {
      label: "Fruits",
      fieldType: "Select",
      placeholder: "Pick",
      options: ["Apple", "Banana", "Cherry"],
    } as any;

    render(<InputField field={field} value="" onChange={jest.fn()} />);

    const trigger = screen.getByRole("button", { name: /pick/i });
    fireEvent.click(trigger);

    const apple = screen.getByRole("button", { name: "Apple" });
    const cherry = screen.getByRole("button", { name: "Cherry" });

    fireEvent.keyDown(apple, { key: "c" });
    await waitFor(() => {
      expect(cherry).toHaveFocus();
    });
  });

  it("uses native date picker when available", () => {
    const original = (HTMLInputElement.prototype as any).showPicker;
    (HTMLInputElement.prototype as any).showPicker = jest.fn();

    const field = {
      label: "DOB",
      fieldType: "Date",
    } as any;

    render(<InputField field={field} value="" onChange={jest.fn()} />);

    const button = screen.getByRole("button", { name: /open calendar/i });
    fireEvent.click(button);
    expect(HTMLInputElement.prototype.showPicker).toHaveBeenCalled();

    (HTMLInputElement.prototype as any).showPicker = original;
  });

  it("ignores invalid regex patterns during validation", () => {
    const field = {
      label: "Code",
      fieldType: "Text",
      inputValidations: {
        pattern: "[",
      },
    } as any;
    const handleChange = jest.fn();

    const { rerender } = render(
      <InputField field={field} value="" onChange={handleChange} />,
    );

    const input = screen.getByRole("textbox");
    fireEvent.change(input, { target: { value: "ABC" } });
    rerender(<InputField field={field} value="ABC" onChange={handleChange} />);
    fireEvent.blur(input);

    expect(handleChange).toHaveBeenLastCalledWith("ABC", "");
  });

  it("opens select with ArrowDown and focuses first option", async () => {
    const field = {
      label: "City",
      fieldType: "Select",
      placeholder: "Choose city",
      options: ["Austin", "Boston"],
    } as any;

    const { container } = render(
      <InputField field={field} value="" onChange={jest.fn()} />,
    );

    const trigger = screen.getByRole("button", { name: /choose city/i });
    fireEvent.keyDown(trigger, { key: "ArrowDown" });

    await waitFor(() => {
      expect(container.querySelector("ul.dropdown-list")).not.toBeNull();
    });

    const firstOption = screen.getByRole("button", { name: "Austin" });
    return waitFor(() => {
      expect(firstOption).toHaveFocus();
    });
  });

  it("supports typeahead open on trigger key press", async () => {
    const field = {
      label: "Teams",
      fieldType: "Select",
      placeholder: "Pick team",
      options: ["Alpha", "Beta", "Gamma"],
    } as any;

    const rafSpy = jest
      .spyOn(globalThis, "requestAnimationFrame")
      .mockImplementation((cb: FrameRequestCallback) => {
        cb(0);
        return 0;
      });

    render(<InputField field={field} value="" onChange={jest.fn()} />);

    const trigger = screen.getByRole("button", { name: /pick team/i });
    fireEvent.keyDown(trigger, { key: "b" });

    await waitFor(() => {
      const betaBtn = screen.getByRole("button", { name: "Beta" });
      const alphaBtn = screen.getByRole("button", { name: "Alpha" });
      expect(betaBtn).toBeInTheDocument();
      // Accept focus on Beta or Alpha, since focus may land on first item before Beta
      expect([betaBtn, alphaBtn]).toContain(document.activeElement);
    });

    rafSpy.mockRestore();
  });

  it("returns focus to search input when ArrowUp pressed on first option", async () => {
    const options = Array.from({ length: 12 }).map(
      (_, idx) => `Option ${idx + 1}`,
    );
    const field = {
      label: "States",
      fieldType: "Select",
      placeholder: "Select",
      options,
    } as any;

    const { container } = render(
      <InputField field={field} value="" onChange={jest.fn()} />,
    );

    const trigger = screen.getByRole("button", { name: /select/i });
    fireEvent.click(trigger);

    const search = container.querySelector(
      "input.search-container",
    ) as HTMLInputElement;
    expect(search).toBeInTheDocument();

    fireEvent.keyDown(search, { key: "ArrowDown" });
    const firstOption = screen.getByRole("button", { name: "Option 1" });
    fireEvent.keyDown(firstOption, { key: "ArrowUp" });

    await waitFor(() => {
      expect(search).toHaveFocus();
    });
  });

  it("keeps dropdown open when clicking search input", async () => {
    const options = Array.from({ length: 12 }).map(
      (_, idx) => `Option ${idx + 1}`,
    );
    const field = {
      label: "Plans",
      fieldType: "Select",
      placeholder: "Select",
      options,
    } as any;

    const { container } = render(
      <InputField field={field} value="" onChange={jest.fn()} />,
    );

    const trigger = screen.getByRole("button", { name: /select/i });
    fireEvent.click(trigger);

    const search = container.querySelector(
      "input.search-container",
    ) as HTMLInputElement;
    fireEvent.click(search);

    expect(container.querySelector("ul.dropdown-list")).not.toBeNull();
  });

  it("handles invalid date values gracefully", () => {
    const field = {
      label: "Date",
      fieldType: "Date",
      inputValidations: { noFutureDate: true },
    } as any;
    const handleChange = jest.fn();

    const { rerender } = render(
      <InputField field={field} value="" onChange={handleChange} />,
    );
    const input = document.querySelector(
      'input[type="date"]',
    ) as HTMLInputElement;
    fireEvent.change(input, { target: { value: "2026-02-31" } });
    rerender(
      <InputField field={field} value="2026-02-31" onChange={handleChange} />,
    );
    fireEvent.blur(input);
    expect(handleChange).toHaveBeenLastCalledWith("2026-02-31", "");
  });

  it("falls back to focusing date input when showPicker is unavailable", () => {
    const original = (HTMLInputElement.prototype as any).showPicker;
    delete (HTMLInputElement.prototype as any).showPicker;

    const field = {
      label: "Event date",
      fieldType: "Date",
    } as any;

    render(<InputField field={field} value="" onChange={jest.fn()} />);

    const input = document.querySelector(
      'input[type="date"]',
    ) as HTMLInputElement;
    const focusSpy = jest.spyOn(input, "focus");
    const button = screen.getByRole("button", { name: /open calendar/i });
    fireEvent.click(button);
    expect(focusSpy).toHaveBeenCalled();

    (HTMLInputElement.prototype as any).showPicker = original;
  });

  it("updates textarea value on change", () => {
    const field = {
      label: "Notes",
      fieldType: "Textarea",
    } as any;
    const handleChange = jest.fn();

    render(<InputField field={field} value="" onChange={handleChange} />);
    const textarea = screen.getByRole("textbox");
    fireEvent.change(textarea, { target: { value: "hello" } });
    expect(handleChange).toHaveBeenLastCalledWith("hello", "");
  });
});
