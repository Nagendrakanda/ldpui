import React from "react";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import SurveyLayoutWithoutStepper from "@/layouts/member/SurveyLayoutWithoutStepper";

jest.mock("@/services/formSubmit.service", () => ({
  callSubmitAPI: jest.fn().mockResolvedValue(true),
}));

jest.mock("@/layouts/common/ADAInputLayout", () => ({
  __esModule: true,
  default: (props: any) => {
    const slug = props.currentStep?.forms?.[0]?.fields?.slug ?? "slug1";
    return (
      <div data-testid="ADAInputLayout" {...props}>
        <label htmlFor="Field Label">Field Label</label>
        <input
          id="Field Label"
          aria-label="Field Label"
          onChange={(e) => props.handleChange?.(slug, e.target.value)}
        />
      </div>
    );
  },
}));
jest.mock("@/layouts/common/ConditionalRadioLayout", () => ({
  __esModule: true,
  default: (props: any) => (
    <div data-testid="ConditionalRadioLayout" {...props}>
      <button type="button" onClick={() => props.toggleDropdown?.("slug1")}>
        Toggle Dropdown
      </button>
      <button type="button" onClick={() => props.closeDropdown?.("slug1")}>
        Close Dropdown
      </button>
    </div>
  ),
}));
jest.mock("@/layouts/common/RadioAndDropdownLayout", () => ({
  __esModule: true,
  default: (props: any) => (
    <div data-testid="RadioAndDropdownLayout" {...props} />
  ),
}));
jest.mock("@contentful/rich-text-react-renderer", () => ({
  documentToReactComponents: () => <span data-testid="rich-text">desc</span>,
}));
jest.mock("next/image", () => (props: any) => (
  <img {...props} alt={props.alt || "img"} />
));
window.scrollTo = jest.fn();

const makeSection = (theme: string, slug = "slug1") => ({
  fields: {
    title: "Section Title",
    theme: [{ fields: { dynamicStyles: { questionTheme: theme } } }],
    forms: [
      {
        fields: {
          slug,
          label: "Field Label",
          required: true,
        },
      },
    ],
  },
});

const baseData = JSON.parse(
  JSON.stringify({
    sections: [makeSection("form-fields-group")],
    actions: [
      { fields: { slug: "reset-form-button", title: "Reset" } },
      { fields: { slug: "submit-button-for-survey", title: "Submit" } },
    ],
    cards: [
      {
        fields: {
          title: "Success!",
          subTitle: "Submitted successfully.",
          icons: [
            {
              fields: {
                icon: {
                  fields: { file: { url: "/icon.png" }, title: "Success Icon" },
                },
              },
            },
          ],
        },
      },
    ],
  }),
);

describe("SurveyLayoutWithoutStepper", () => {
  it("renders with minimal data", () => {
    render(
      <SurveyLayoutWithoutStepper
        data={{ slug: "test-survey", sections: [] }}
      />,
    );
  });

  it("renders ADAInputLayout for form-fields-group", () => {
    render(<SurveyLayoutWithoutStepper data={baseData} />);
    expect(screen.getByTestId("ADAInputLayout")).toBeInTheDocument();
  });

  it("renders ConditionalRadioLayout for radio-and-select-dropdowns-group", () => {
    const data = {
      ...baseData,
      sections: [makeSection("radio-and-select-dropdowns-group")],
    };
    render(<SurveyLayoutWithoutStepper data={data} />);
    expect(screen.getByTestId("ConditionalRadioLayout")).toBeInTheDocument();
  });

  it("renders RadioAndDropdownLayout for conditional-radio-group", () => {
    const data = {
      ...baseData,
      sections: [makeSection("conditional-radio-group")],
    };
    render(<SurveyLayoutWithoutStepper data={data} />);
    expect(screen.getByTestId("RadioAndDropdownLayout")).toBeInTheDocument();
  });

  it("disables submit button if form invalid", () => {
    render(<SurveyLayoutWithoutStepper data={baseData} />);
    const submitBtn = screen.getByRole("button", { name: /submit/i });
    expect(submitBtn).toBeDisabled();
  });

  it("shows and closes success card on submit when form is valid", async () => {
    render(<SurveyLayoutWithoutStepper data={baseData} />);

    const submitBtn = screen.getByRole("button", { name: /submit/i });

    // Fill required field to make form valid
    fireEvent.change(screen.getByLabelText(/field label/i), {
      target: { value: "test" },
    });

    await waitFor(() => {
      expect(submitBtn).not.toBeDisabled();
    });

    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(screen.getByText(/success!/i)).toBeInTheDocument();
    });

    // Close success card
    fireEvent.click(screen.getByLabelText(/close success message/i));
    expect(screen.queryByText(/success!/i)).not.toBeInTheDocument();
  });

  it("resets form and errors on reset button click", async () => {
    render(<SurveyLayoutWithoutStepper data={baseData} />);

    const input = screen.getByLabelText(/field label/i);
    const submitBtn = screen.getByRole("button", { name: /submit/i });

    // Make form valid, then reset and ensure it's invalid again
    fireEvent.change(input, { target: { value: "test" } });

    await waitFor(() => {
      expect(submitBtn).not.toBeDisabled();
    });

    fireEvent.click(screen.getByRole("button", { name: /reset/i }));

    await waitFor(() => {
      expect(submitBtn).toBeDisabled();
    });
  });

  it("toggles dropdowns via toggleDropdown and closeDropdown", () => {
    const data = {
      ...baseData,
      sections: [makeSection("radio-and-select-dropdowns-group")],
    };
    render(<SurveyLayoutWithoutStepper data={data} />);
    const layout = screen.getByTestId("ConditionalRadioLayout");

    // Click the mocked buttons to exercise toggleDropdown and closeDropdown
    fireEvent.click(screen.getByText("Toggle Dropdown"));
    fireEvent.click(screen.getByText("Close Dropdown"));

    expect(layout).toBeInTheDocument();
  });
});
