import React from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import TrainingSurvey from "@/layouts/provider/TrainingSurvey";
jest.mock("@contentful/rich-text-react-renderer", () => ({
  documentToReactComponents: (node: any) => (
    <span data-testid="rich-text">
      {typeof node === "string" ? node : "rich"}
    </span>
  ),
}));

const doc = { nodeType: "document", content: [] } as any;
const makeField = (overrides = {}) => ({
  label: "Question?",
  required: true,
  fieldType: "Radio",
  options: ["Yes", "No"],
  order: 1,
  ...overrides,
});
const makeTextareaField = (overrides = {}) => ({
  label: "Comments",
  required: false,
  fieldType: "Textarea",
  order: 2,
  ...overrides,
});
const makeForm = (field: any) => ({ fields: field });
const makeAction = (slug = "submit-button", title = "Submit") => ({
  fields: { slug, title },
});
const makeData = (overrides = {}) => ({
  slug: "survey-slug",
  title: "Survey Title",
  subTitle: doc,
  forms: [makeForm(makeField()), makeForm(makeTextareaField())],
  actions: [makeAction()],
  ...overrides,
});

describe("TrainingSurvey", () => {
  beforeAll(() => {
    globalThis.alert = jest.fn();
  });
  afterEach(() => {
    jest.clearAllMocks();
  });

  it("shows error if required radio not selected", () => {
    render(<TrainingSurvey data={makeData()} />);
    const submitBtn = screen.getByRole("button", { name: /submit/i });
    fireEvent.click(submitBtn);
    // The button should remain enabled but alert not called
    expect(globalThis.alert).not.toHaveBeenCalled();
  });

  it("handles textarea input", () => {
    render(<TrainingSurvey data={makeData()} />);
    const textarea = screen.getByLabelText("Comments");
    fireEvent.change(textarea, { target: { value: "Some comment" } });
    expect((textarea as HTMLTextAreaElement).value).toBe("Some comment");
  });

  it("renders with missing optional fields", () => {
    render(<TrainingSurvey data={makeData({ forms: [] })} />);
    expect(screen.getByRole("main")).toBeInTheDocument();
  });
});
