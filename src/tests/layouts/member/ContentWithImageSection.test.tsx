import React from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import ContentWithImageSection from "@/layouts/member/ContentWithImageSection";
jest.mock("next/image", () => (props: any) => (
  <img {...props} alt={props.alt || "test-icon"} />
));
jest.mock("@contentful/rich-text-react-renderer", () => ({
  documentToReactComponents: (node: any) => (
    <span data-testid="rich-text">
      {typeof node === "string" ? node : "rich"}
    </span>
  ),
}));
jest.mock("@fortawesome/react-fontawesome", () => ({
  FontAwesomeIcon: (props: any) => <span data-testid="fa-icon" {...props} />,
}));
const mockBack = jest.fn();
jest.mock("next/navigation", () => ({ useRouter: () => ({ back: mockBack }) }));

const doc = { nodeType: "document", content: [] } as any;
const makeData = (overrides = {}) => ({
  title: "Main Title",
  primaryImage: [{ fields: { file: { url: "/img.png" } } }],
  description: doc,
  actions: [{ fields: { title: "Back Action" } }],
  ...overrides,
});

describe("ContentWithImageSection", () => {
  beforeEach(() => {
    mockBack.mockClear();
  });

  it("renders image, title, description, and action button", () => {
    render(<ContentWithImageSection data={makeData()} />);
    // The title is rendered as the image alt, not as visible text
    expect(screen.getByRole("img", { name: "Main Title" })).toBeInTheDocument();
    expect(screen.getByTestId("rich-text")).toBeInTheDocument();
    expect(screen.getByRole("img")).toHaveAttribute(
      "src",
      expect.stringContaining("img.png"),
    );
    expect(screen.getByText("Back Action")).toBeInTheDocument();
    expect(screen.getByTestId("fa-icon")).toBeInTheDocument();
  });

  it("calls router.back when action button is clicked", () => {
    render(<ContentWithImageSection data={makeData()} />);
    fireEvent.click(screen.getByRole("button"));
    expect(mockBack).toHaveBeenCalled();
  });

  it("renders without image if no image url", () => {
    render(<ContentWithImageSection data={makeData({ primaryImage: [] })} />);
    expect(screen.queryByRole("img")).not.toBeInTheDocument();
  });

  it("renders without description", () => {
    render(
      <ContentWithImageSection data={makeData({ description: undefined })} />,
    );
    expect(screen.queryByTestId("rich-text")).not.toBeInTheDocument();
  });

  it("renders without actions", () => {
    render(<ContentWithImageSection data={makeData({ actions: [] })} />);
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });

  it("renders with missing optional fields", () => {
    render(<ContentWithImageSection data={{ title: "T" }} />);
  });
});
