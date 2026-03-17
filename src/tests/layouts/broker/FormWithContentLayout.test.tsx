import { render, screen } from "@testing-library/react";
import FormWithContentLayout from "@/layouts/broker/FormWithContentLayout";
jest.mock("@contentful/rich-text-react-renderer", () => ({
  documentToReactComponents: (node: any) => (
    <span data-testid="rich-text">
      {typeof node === "string" ? node : "rich"}
    </span>
  ),
}));
jest.mock("@/components/FormComponent", () => (props: any) => (
  <div data-testid="form-component" {...props} />
));

const doc = { nodeType: "document", content: [] } as any;
const makeData = (overrides = {}) => ({
  title: "Form Title",
  description: doc,
  sections: [],
  cards: [],
  ...overrides,
});

describe("FormWithContentLayout", () => {
  it("renders title, description, and form", () => {
    render(<FormWithContentLayout data={makeData()} />);
    expect(screen.getByText("Form Title")).toBeInTheDocument();
    expect(screen.getByTestId("rich-text")).toBeInTheDocument();
    expect(screen.getByTestId("form-component")).toBeInTheDocument();
  });

  it("renders without title and description", () => {
    render(
      <FormWithContentLayout
        data={makeData({ title: undefined, description: undefined })}
      />,
    );
    expect(screen.getByTestId("form-component")).toBeInTheDocument();
  });

  it("renders with missing optional fields", () => {
    render(<FormWithContentLayout data={{ sections: [], cards: [] }} />);
    expect(screen.getByTestId("form-component")).toBeInTheDocument();
  });
});
