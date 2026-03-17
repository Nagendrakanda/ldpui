import React from "react";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import DocumentsByLanguageLayout from "@/layouts/member/DocumentsByLanguageLayout";
jest.mock("next/image", () => (props: any) => (
  <img
    alt="test-image"
    {...Object.fromEntries(Object.entries(props).filter(([k]) => k !== "fill"))}
  />
));
jest.mock("next/link", () => (props: any) => (
  <a {...props}>{props.children}</a>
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

const doc = { nodeType: "document", content: [] } as any;
const makeIcon = (
  slug: string = "pdficon",
  url: string = "/icon.png",
  text?: any,
) => ({
  fields: {
    slug,
    icon: { fields: { file: { url }, title: "icon-title" } },
    ...(text === undefined ? {} : { text }),
  },
});
const makeLink = (
  lang = "english",
  title = "Doc Title",
  url = "/doc.pdf",
  icons = [makeIcon()],
) => ({
  fields: { title, languageToggle: lang, icons, url },
});
const makeStateRef = (lang = "english", title = "CA", url = "/ca.pdf") => ({
  sys: { id: Math.random().toString() },
  fields: { title, links: [makeLink(lang, "CA Doc", url)] },
});
const makeSection = (
  layout: string,
  links: any[],
  title = "Section Title",
) => ({
  fields: { layout, links, title },
});
const makeData = (overrides = {}) => ({
  title: "Main Title",
  description: doc,
  subTitle: doc,
  bulletPoints: ["English", "Spanish"],
  primaryContent: doc,
  secondaryContent: doc,
  linkSection: [
    makeSection("link-section-layout-1", [
      makeLink("english"),
      makeLink("spanish", "Doc ES", "/doc-es.pdf"),
    ]),
    makeSection("link-section-layout-2", [
      makeStateRef("english"),
      makeStateRef("spanish", "TX", "/tx.pdf"),
    ]),
  ],
  icons: [makeIcon("error", "/error.png", "No forms found for")],
  ...overrides,
});

describe("DocumentsByLanguageLayout", () => {
  it("renders all main sections, dropdown, and links", () => {
    render(<DocumentsByLanguageLayout data={makeData()} />);
    expect(screen.getByText("Main Title")).toBeInTheDocument();
    expect(screen.getAllByTestId("rich-text").length).toBeGreaterThan(0);
    expect(screen.getByRole("button")).toBeInTheDocument();
    expect(screen.getByText(/Doc Title/i)).toBeInTheDocument();
    expect(screen.getByText("CA Doc")).toBeInTheDocument();
    // icon is rendered via FontAwesome mock, not an <img>
    expect(screen.getByTestId("fa-icon")).toBeInTheDocument();
    expect(screen.getAllByText("Section Title").length).toBeGreaterThan(0);
  });

  it("dropdown opens, filters, and selects language", () => {
    render(<DocumentsByLanguageLayout data={makeData()} />);
    const dropdownBtn = screen.getByRole("button");
    fireEvent.click(dropdownBtn);
    // Dropdown should now show language options as buttons
    expect(
      screen.getAllByRole("button", { name: /english|spanish/i }).length,
    ).toBeGreaterThan(0);
    fireEvent.change(screen.getByRole("textbox"), {
      target: { value: "span" },
    });
    expect(screen.getByText("Spanish")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Spanish" }));
    expect(screen.getByText("Spanish")).toBeInTheDocument();
  });

  it("shows error message if no forms in selected language", () => {
    const data = makeData({
      bulletPoints: ["French"],
      linkSection: [
        makeSection("link-section-layout-1", []),
        makeSection("link-section-layout-2", []),
      ],
    });
    render(<DocumentsByLanguageLayout data={data} />);
    expect(screen.getByText(/No forms found for/i)).toBeInTheDocument();
    expect(screen.getByRole("img")).toHaveAttribute(
      "src",
      expect.stringContaining("error.png"),
    );
  });

  it("renders with missing optional fields", () => {
    render(
      <DocumentsByLanguageLayout data={{ title: "T", bulletPoints: [] }} />,
    );
    expect(screen.getByText("T")).toBeInTheDocument();
  });

  it("renders only national section if no state section", () => {
    const data = makeData({
      linkSection: [makeSection("link-section-layout-1", [makeLink()])],
    });
    render(<DocumentsByLanguageLayout data={data} />);
    expect(screen.getByText(/Doc Title/i)).toBeInTheDocument();
  });

  it("renders only state section if no national section", () => {
    const data = makeData({
      linkSection: [makeSection("link-section-layout-2", [makeStateRef()])],
    });
    render(<DocumentsByLanguageLayout data={data} />);
    expect(screen.getByText("CA Doc")).toBeInTheDocument();
  });

  it("renders secondary content if present and forms exist", () => {
    render(<DocumentsByLanguageLayout data={makeData()} />);
    expect(screen.getAllByTestId("rich-text").length).toBeGreaterThan(0);
  });

  it("shows no-languages-found message when search yields no results", () => {
    render(<DocumentsByLanguageLayout data={makeData()} />);
    const dropdownBtn = screen.getByRole("button");
    fireEvent.click(dropdownBtn);

    const input = screen.getByRole("textbox");
    fireEvent.change(input, { target: { value: "zzz" } });
    expect(screen.getByText(/language not available/i)).toBeInTheDocument();
  });

  it("supports typeahead and Enter selection from search input", async () => {
    render(<DocumentsByLanguageLayout data={makeData()} />);
    const dropdownBtn = screen.getByRole("button");

    fireEvent.keyDown(dropdownBtn, { key: "s", altKey: false, ctrlKey: false, metaKey: false });
    const input = await screen.findByRole("textbox");
    expect((input as HTMLInputElement).value).toBe("s");

    fireEvent.keyDown(input, { key: "Enter" });
    await waitFor(() => {
      expect(screen.queryByRole("textbox")).toBeNull();
    });
    expect(dropdownBtn.textContent).toContain("Spanish");
  });

  it("renders rich-text error message when icon text is not a string", () => {
    const data = makeData({
      bulletPoints: ["French"],
      linkSection: [
        makeSection("link-section-layout-1", []),
        makeSection("link-section-layout-2", []),
      ],
      icons: [
        makeIcon("error", "/error.png", {
          nodeType: "paragraph",
          content: [{ value: "No forms for" }],
        } as any),
      ],
    });

    render(<DocumentsByLanguageLayout data={data} />);
    expect(screen.getAllByTestId("rich-text").length).toBeGreaterThan(0);
  });

  it("opens dropdown with ArrowUp and closes search on Escape", async () => {
    render(<DocumentsByLanguageLayout data={makeData()} />);
    const dropdownBtn = screen.getByRole("button");

    fireEvent.keyDown(dropdownBtn, { key: "ArrowUp" });
    await screen.findByRole("button", { name: "Spanish" });
    const searchInput = screen.getByRole("textbox");
    expect(searchInput).toHaveFocus();

    fireEvent.keyDown(searchInput, { key: "Escape" });
    await waitFor(() => {
      expect(screen.queryByRole("textbox")).toBeNull();
    });
  });

  it("renders left and right icons for state links when provided", () => {
    const data = makeData({
      icons: [
        makeIcon("pdf-icon", "/left.png"),
        makeIcon("form-icon", "/right.png"),
      ],
    });

    render(<DocumentsByLanguageLayout data={data} />);
    const imgs = screen.getAllByRole("img");
    expect(imgs.some((img) => (img as HTMLImageElement).src.includes("left.png"))).toBe(true);
    expect(imgs.some((img) => (img as HTMLImageElement).src.includes("right.png"))).toBe(true);
  });
});
