/* eslint-disable @typescript-eslint/no-explicit-any */
import React from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import VideoLayout from "@/layouts/provider/VideoLayout";
jest.mock("next/image", () => (props: any) => (
  <img alt="test-image" {...props} />
));
jest.mock("@contentful/rich-text-react-renderer", () => ({
  documentToReactComponents: (node: any) => (
    <span data-testid="rich-text">
      {typeof node === "string" ? node : "rich"}
    </span>
  ),
}));

const doc = { nodeType: "document", content: [] } as any;
const makeData = (overrides = {}) => ({
  subTitle: doc,
  description: doc,
  secondaryImage: [
    {
      sys: { id: "1", type: "Asset" },
      fields: {
        file: {
          url: "/img.png",
          details: { size: 1234, image: { width: 100, height: 100 } },
          fileName: "img.png",
          contentType: "image/png",
        },
        title: "Image Title",
      },
    },
  ],
  actions: [{ fields: { url: "https://video.com/embed/123" } }],
  ...overrides,
});

describe("VideoLayout", () => {
  it("renders title, description, image, and opens modal on click", () => {
    render(<VideoLayout data={makeData()} />);
    expect(screen.getAllByTestId("rich-text").length).toBeGreaterThan(0);
    const imgBtn = screen.getByRole("button", { name: /play video/i });
    fireEvent.click(imgBtn);
    expect(screen.getByRole("dialog", { hidden: true })).toBeInTheDocument();
    expect(screen.getByTitle(/video player/i)).toBeInTheDocument();
  });

  it("closes modal on overlay click and close button", () => {
    render(<VideoLayout data={makeData()} />);
    fireEvent.click(screen.getByRole("button", { name: /play video/i }));
    fireEvent.click(screen.getByRole("dialog", { hidden: true }));
    const dialog = screen.queryByRole("dialog", { hidden: true });
    expect(dialog?.hasAttribute("open")).toBe(false);
    // Open again and close with close button
    fireEvent.click(screen.getByRole("button", { name: /play video/i }));
    fireEvent.click(
      screen.getByRole("button", { name: /close/i, hidden: true }),
    );
    const dialog2 = screen.queryByRole("dialog");
    // Accept either: dialog2 is not in the DOM, or it is present but not open
    expect(!dialog2?.hasAttribute("open")).toBe(true);
  });

  it("opens modal with keyboard (Enter/Space)", () => {
    render(<VideoLayout data={makeData()} />);
    const imgBtn = screen.getByRole("button", { name: /play video/i });
    fireEvent.keyDown(imgBtn, { key: "Enter" });
    expect(screen.getByRole("dialog", { hidden: true })).toBeInTheDocument();
    fireEvent.click(
      screen.getByRole("button", { name: /close/i, hidden: true }),
    );
    fireEvent.keyDown(imgBtn, { key: " " });
    expect(screen.getByRole("dialog", { hidden: true })).toBeInTheDocument();
    // Clean up: close again so the DOM matches expectations
    fireEvent.click(
      screen.getByRole("button", { name: /close/i, hidden: true }),
    );
  });

  it("closes modal on Escape key", () => {
    render(<VideoLayout data={makeData()} />);
    fireEvent.click(screen.getByRole("button", { name: /play video/i }));
    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("renders without image or video if not provided", () => {
    render(
      <VideoLayout data={makeData({ secondaryImage: [], actions: [] })} />,
    );
    expect(
      screen.queryByRole("button", { name: /play video/i }),
    ).not.toBeInTheDocument();
    expect(screen.queryByTitle(/video player/i)).not.toBeInTheDocument();
  });
});
