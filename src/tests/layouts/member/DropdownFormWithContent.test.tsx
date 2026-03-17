import React from "react";
import { render, screen, fireEvent, act } from "@testing-library/react";
import DropdownFormWithContent from "@/layouts/member/DropdownFormWithContent";
import { UITexts } from "@/utils/constants";

jest.mock("next/image", () => ({
  __esModule: true,
  default: ({ src, alt, width, height }: any) => (
    <img
      src={
        typeof src === "string" && src.startsWith("//") ? `https:${src}` : src
      }
      alt={alt}
      width={String(width)}
      height={String(height)}
    />
  ),
}));

jest.mock("next/link", () => ({
  __esModule: true,
  default: ({ href, children, ...rest }: any) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));

jest.mock("@/components/FormComponent", () => (props: any) => (
  <div data-testid="mock-form" data-preview={String(props.preview)} />
));

jest.mock("@fortawesome/react-fontawesome", () => ({
  FontAwesomeIcon: () => <span data-testid="fa-icon" />,
}));

jest.mock("@/utils/commonHelper", () => ({
  getSafeImageSrc: (u: string) =>
    typeof u === "string" && u.startsWith("//") ? `https:${u}` : u,
  getLinkTargetProps: (isInternal: boolean) =>
    isInternal
      ? { target: "_self" }
      : { target: "_blank", rel: "noopener noreferrer" },
  isExternalLink: (url: string) => /^https?:\/\//.test(url),
}));

jest.mock("@contentful/rich-text-react-renderer", () => ({
  documentToReactComponents: (node: any, options?: any) => {
    // Use renderNode when provided so DropdownFormWithContent richTextOptions are exercised
    if (!node) return null;
    const renderer = options?.renderNode?.[node.nodeType];
    if (renderer) {
      const children =
        node.content?.map((child: any) =>
          React.createElement(
            "span",
            { key: String(child.value ?? JSON.stringify(child)) },
            child.value ?? null,
          ),
        ) ?? null;
      return renderer(node, children);
    }
    // Fallback deterministic render for nodes without a custom renderer
    return <span data-testid="rich">{JSON.stringify(node)}</span>;
  },
}));

describe("DropdownFormWithContent", () => {
  afterEach(() => {
    jest.clearAllMocks();
    document.body.innerHTML = "";
  });

  const makeBase = () => ({
    forms: [
      {
        fields: {
          slug: UITexts.grievanceStateC,
          options: ["California", "Nevada", "Arizona"],
        },
      },
    ],
    sections: [
      {
        fields: {
          slug: UITexts.fileonline,
          subTitle: {
            nodeType: "paragraph",
            content: [
              { value: "SubTitleText" },
              { value: "MainContentText" },
              { value: "SecondarySub" },
            ],
          },
          sections: [
            {
              fields: {
                forms: [{ id: "f1" }],
              },
            },
          ],
        },
      },
    ],
    slug: "test-slug",
  });

  it("renders internal and external hyperlinks with correct targets", () => {
    const data = {
      ...makeBase(),
      subTitle: {
        nodeType: "hyperlink",
        data: { uri: "/internal-page" },
        content: [{ value: "Internal Link" }],
      },
      secondaryContent: {
        nodeType: "hyperlink",
        data: { uri: "https://external.example.com" },
        content: [{ value: "External Link" }],
      },
    };

    render(<DropdownFormWithContent data={data as any} />);

    const internalLink = screen
      .getByText("Internal Link")
      .closest("a") as HTMLAnchorElement;
    const externalLink = screen
      .getByText("External Link")
      .closest("a") as HTMLAnchorElement;

    expect(internalLink).not.toBeNull();
    expect(internalLink.getAttribute("href")).toBe("/internal-page");
    expect(internalLink.target).toBe("_self");

    expect(externalLink).not.toBeNull();
    expect(externalLink.href).toBe("https://external.example.com/");
    expect(externalLink.target).toBe("_blank");
    expect(externalLink.rel).toBe("noopener noreferrer");
  });

  it("renders subtitle (when provided) and dropdown button", () => {
    const data = {
      ...makeBase(),
      subTitle: {
        nodeType: "paragraph",
        content: [{ value: "Sub title here" }],
      },
    };
    render(<DropdownFormWithContent data={data as any} />);

    expect(screen.getByTestId("rich")).toBeInTheDocument();
    const btn = screen.getByRole("button", { name: /select/i });
    expect(btn).toBeInTheDocument();
    expect(btn.textContent).toMatch(/Select/i);
  });

  it("opens dropdown, filters by search, keyboard navigates and selects option (shows FormComponent)", () => {
    const data = makeBase();
    render(<DropdownFormWithContent data={data as any} />);

    const btn = screen.getByRole("button", { name: /select/i });
    // open dropdown
    act(() => btn.click());
    // input exists
    const input = screen.getByRole("textbox") as HTMLInputElement;
    expect(input).toBeInTheDocument();

    // search filter to "Nev"
    fireEvent.change(input, { target: { value: "Nev" } });
    expect(input.value).toBe("Nev");

    // ArrowDown then Enter to select the highlighted (first) filtered option
    fireEvent.keyDown(input, { key: "ArrowDown" });
    fireEvent.keyDown(input, { key: "Enter" });

    // FormComponent should render because sections[0].fields contains forms (isFormSection true)
    expect(screen.getByTestId("mock-form")).toBeInTheDocument();
  });

  it("selects option via click and shows selectedCard content, subTitle (california branch) and secondaryContent", () => {
    const data = makeBase();
    render(<DropdownFormWithContent data={data as any} />);
    const btn = screen.getByRole("button", { name: /select/i });
    act(() => btn.click());

    // click California option
    const optionBtn = screen.getByText("California");
    act(() => optionBtn.click());

    // Because selectedState === "California" and resolved card exists, subTitle/main content/secondary should render
    expect(
      screen
        .getAllByTestId("rich")
        .some((n) => n.textContent?.includes("SubTitleText")),
    ).toBe(true);
    expect(
      screen
        .getAllByTestId("rich")
        .some((n) => n.textContent?.includes("MainContentText")),
    ).toBe(true);
    expect(
      screen
        .getAllByTestId("rich")
        .some((n) => n.textContent?.includes("SecondarySub")),
    ).toBe(true);
  });

  it("closes dropdown on outside click", () => {
    const data = makeBase();
    render(<DropdownFormWithContent data={data as any} />);
    const btn = screen.getByRole("button", { name: /select/i });
    act(() => btn.click());
    // menu should be present
    expect(screen.getByText("California")).toBeInTheDocument();

    // click outside
    act(() => {
      const evt = new MouseEvent("mousedown", { bubbles: true });
      document.body.dispatchEvent(evt);
    });

    // menu should be closed (option not in document)
    expect(screen.queryByText("California")).toBeNull();
  });

  it("handles no matching options gracefully (Enter/Arrow keys no-ops)", () => {
    const data = makeBase();
    data.forms[0].fields.options = [];
    render(<DropdownFormWithContent data={data as any} />);
    const btn = screen.getByRole("button", { name: /select/i });
    act(() => btn.click());
    const input = screen.getByRole("textbox");
    // Arrow keys and Enter should not throw
    fireEvent.keyDown(input, { key: "ArrowDown" });
    fireEvent.keyDown(input, { key: "ArrowUp" });
    fireEvent.keyDown(input, { key: "Enter" });
    // nothing selected, FormComponent not rendered
    expect(screen.queryByTestId("mock-form")).toBeNull();
  });

  it("handles embedded entry without fields gracefully", () => {
    const data = {
      ...makeBase(),
      secondaryContent: {
        nodeType: "embedded-entry-inline",
        data: { target: {} },
        content: [],
      },
    };

    render(<DropdownFormWithContent data={data as any} />);
    // Component should render normally without throwing
    const btn = screen.getByRole("button", { name: /select/i });
    expect(btn).toBeInTheDocument();
  });

  it("renders embedded entry icon using rich text options", () => {
    const data = {
      ...makeBase(),
      secondaryContent: {
        nodeType: "embedded-entry-inline",
        data: {
          target: {
            fields: {
              icon: { fields: { file: { url: "//icon.png" } } },
              title: "Icon Title",
            },
          },
        },
        content: [],
      },
    };

    render(<DropdownFormWithContent data={data as any} />);

    const img = screen.getByAltText("Icon Title") as HTMLImageElement;
    expect(img).toBeInTheDocument();
    expect(img.src).toContain("https://icon.png");
  });

  it("updates dropdown scroll when navigating with keyboard", () => {
    const data = makeBase();
    const { container } = render(
      <DropdownFormWithContent data={data as any} />,
    );

    const btn = screen.getByRole("button", { name: /select/i });
    act(() => btn.click());

    const dropdown = container.querySelector(
      "ul.custom-dropdown",
    ) as HTMLUListElement;
    expect(dropdown).not.toBeNull();

    Object.defineProperty(dropdown, "clientHeight", {
      value: 50,
      configurable: true,
    });

    const input = screen.getByRole("textbox");

    // Narrow options to a single item so keyboard navigation always targets it
    fireEvent.change(input, { target: { value: "Cal" } });

    const optionButton = screen
      .getByText("California")
      .closest("button") as HTMLButtonElement;

    // First scenario: option is above current scroll, so scrolling moves up to its top
    Object.defineProperty(optionButton, "offsetTop", {
      value: 5,
      configurable: true,
    });
    Object.defineProperty(optionButton, "offsetHeight", {
      value: 10,
      configurable: true,
    });

    dropdown.scrollTop = 20;
    fireEvent.keyDown(input, { key: "ArrowDown" });
    expect(dropdown.scrollTop).toBe(5);

    // Second scenario: option is below the viewport, so scrolling moves down to keep it in view
    Object.defineProperty(optionButton, "offsetTop", {
      value: 80,
      configurable: true,
    });
    Object.defineProperty(optionButton, "offsetHeight", {
      value: 40,
      configurable: true,
    });

    dropdown.scrollTop = 0;
    fireEvent.keyDown(input, { key: "ArrowDown" });
    expect(dropdown.scrollTop).toBe(70);
  });

  it("renders filtered other ways and document actions for selected state, medicaid and language", () => {
    const data = {
      forms: [
        {
          fields: {
            slug: UITexts.grievanceStateC,
            options: ["California"],
          },
        },
        {
          fields: {
            slug: UITexts.medicaidPlan,
            options: ["Yes"],
          },
        },
        {
          fields: {
            slug: "Language",
            options: ["English"],
          },
        },
      ],
      sections: [
        {
          fields: {
            slug: UITexts.fileonline,
            sections: [
              {
                fields: {
                  forms: [{ id: "f1" }],
                },
              },
            ],
          },
        },
        {
          fields: {
            slug: UITexts.otherWaysToFile,
            title: "Other ways",
            sections: [
              {
                fields: {
                  title: "california",
                  actions: [
                    {
                      sys: { id: "act-int" },
                      fields: {
                        title: "Internal Action",
                        url: "/internal-action",
                        isInternal: true,
                        icons: [
                          {
                            fields: {
                              icon: {
                                fields: {
                                  file: { url: "//left-int.png" },
                                },
                              },
                            },
                          },
                          {
                            fields: {
                              icon: {
                                fields: {
                                  file: { url: "//right-int.png" },
                                },
                              },
                            },
                          },
                        ],
                        languageToggle: "English",
                      },
                    },
                    {
                      sys: { id: "act-ext" },
                      fields: {
                        title: "External Action",
                        url: "https://external-action.example",
                        isInternal: false,
                        icons: [
                          {
                            fields: {
                              icon: {
                                fields: {
                                  file: { url: "//left-ext.png" },
                                },
                              },
                            },
                          },
                        ],
                        languageToggle: "English",
                      },
                    },
                  ],
                },
              },
            ], // <-- closes the sections array
            cards: [
              {
                sys: { id: "stateCard1" },
                fields: {
                  title: "California",
                  actions: [
                    {
                      sys: { id: "stateAct1" },
                      fields: {
                        title: "State Card Action",
                        url: "/state-card",
                        isInternal: true,
                      },
                    },
                  ],
                  secondaryContent: [
                    {
                      sys: { id: "sec1" },
                      fields: {
                        subTitle: {
                          nodeType: "paragraph",
                          content: [{ value: "Sec1" }],
                        },
                      },
                    },
                    {
                      sys: { id: "sec2" },
                      fields: {
                        subTitle: {
                          nodeType: "paragraph",
                          content: [{ value: "Sec2" }],
                        },
                      },
                    },
                    {
                      sys: { id: "sec3" },
                      fields: {
                        subTitle: {
                          nodeType: "paragraph",
                          content: [{ value: "Sec3" }],
                        },
                      },
                    },
                    {
                      sys: { id: "sec4" },
                      fields: {
                        subTitle: {
                          nodeType: "paragraph",
                          content: [{ value: "Sec4" }],
                        },
                      },
                    },
                  ],
                },
              },
            ],
          },
        },
        {
          fields: {
            slug: UITexts.moreDocument,
            title: "More documents",
            cards: [
              {
                sys: { id: "docState1" },
                fields: {
                  title: "California",
                  secondaryContent: [
                    {
                      fields: {
                        title: "Yes",
                        actions: [
                          {
                            sys: { id: "docActEn" },
                            fields: {
                              title: "Doc Action EN",
                              url: "/doc-en",
                              isInternal: true,
                              languageToggle: "English",
                            },
                          },
                          {
                            sys: { id: "docActEs" },
                            fields: {
                              title: "Doc Action ES",
                              url: "/doc-es",
                              isInternal: true,
                              languageToggle: "Spanish",
                            },
                          },
                        ],
                      },
                    },
                  ],
                },
              },
            ],
          },
        },
      ],
      slug: "test-slug",
    };

    render(<DropdownFormWithContent data={data as any} />);

    // select dropdowns: state, medicaid, language
    const selectButtons = screen.getAllByRole("button", { name: /select/i });
    const [stateBtn2, medicaidBtn2, languageBtn2] = selectButtons;

    act(() => stateBtn2.click());
    act(() => screen.getByText("California").click());

    act(() => medicaidBtn2.click());
    act(() => screen.getByText("Yes").click());

    act(() => languageBtn2.click());
    act(() => screen.getByText("English").click());

    // open Other ways tab and verify filtered actions use renderActionButton
    const otherWaysTab = screen.getByRole("tab", { name: /Other ways/i });
    act(() => otherWaysTab.click());

    const internalActionLink = screen
      .getByText("Internal Action")
      .closest("a") as HTMLAnchorElement;
    expect(internalActionLink).not.toBeNull();
    expect(internalActionLink.getAttribute("href")).toBe("/internal-action");
    // Internal links may not have a target attribute; allow null or '_self'
    const internalTarget = internalActionLink.getAttribute("target");
    expect([null, "_self"]).toContain(internalTarget);

    const externalActionLink = screen
      .getByText("External Action")
      .closest("a") as HTMLAnchorElement;
    expect(externalActionLink).not.toBeNull();
    expect(externalActionLink.getAttribute("target")).toBe("_blank");
    expect(externalActionLink.getAttribute("rel")).toBe("noopener noreferrer");

    // open More documents tab and verify documentCards filtered by language
    const moreDocsTab = screen.getByRole("tab", {
      name: /More documents/i,
    });
    act(() => moreDocsTab.click());

    expect(screen.getByText("Doc Action EN")).toBeInTheDocument();
    expect(screen.queryByText("Doc Action ES")).toBeNull();
  });

  it("shows no-options alerts when selected values have no matching actions or cards", () => {
    const data = {
      forms: [
        {
          fields: {
            slug: UITexts.grievanceStateC,
            options: ["California"],
          },
        },
        {
          fields: {
            slug: UITexts.medicaidPlan,
            options: ["Yes"],
          },
        },
        {
          fields: {
            slug: "Language",
            options: ["English"],
          },
        },
      ],
      sections: [
        {
          fields: {
            slug: UITexts.fileonline,
            title: "File Online",
            sections: [],
          },
        },
        {
          fields: {
            slug: UITexts.otherWaysToFile,
            title: "Other ways",
            sections: [],
            cards: [],
          },
        },
        {
          fields: {
            slug: UITexts.moreDocument,
            title: "More documents",
            cards: [],
          },
        },
      ],
      slug: "test-slug",
    };

    render(<DropdownFormWithContent data={data as any} />);

    const [stateBtn, medicaidBtn, languageBtn] = screen.getAllByRole("button", {
      name: /select/i,
    });

    fireEvent.click(stateBtn);
    fireEvent.click(screen.getByText("California"));

    fireEvent.click(medicaidBtn);
    fireEvent.click(screen.getByText("Yes"));

    fireEvent.click(languageBtn);
    fireEvent.click(screen.getByText("English"));

    const otherWaysTab = screen.getByRole("tab", { name: /Other ways/i });
    fireEvent.click(otherWaysTab);

    expect(
      screen.getByText(`${UITexts.noOptions} California - English`),
    ).toBeInTheDocument();
    expect(screen.getByText(`${UITexts.noOptions} California`)).toBeInTheDocument();

    const moreDocsTab = screen.getByRole("tab", { name: /More documents/i });
    fireEvent.click(moreDocsTab);

    expect(
      screen.getByText(UITexts.noDocumentsAvailable),
    ).toBeInTheDocument();
  });

  it("uses getPdfUrl when action includes a file name", () => {
    const data = {
      forms: [
        {
          fields: {
            slug: UITexts.grievanceStateC,
            options: ["California"],
          },
        },
        {
          fields: {
            slug: UITexts.medicaidPlan,
            options: ["Yes"],
          },
        },
        {
          fields: {
            slug: "Language",
            options: ["English"],
          },
        },
      ],
      sections: [
        {
          fields: {
            slug: UITexts.fileonline,
            title: "File Online",
            sections: [],
          },
        },
        {
          fields: {
            slug: UITexts.otherWaysToFile,
            title: "Other ways",
            sections: [
              {
                fields: {
                  title: "California",
                  actions: [
                    {
                      sys: { id: "file-action" },
                      fields: {
                        title: "PDF Action",
                        isInternal: true,
                        languageToggle: "English",
                        files: {
                          fields: { file: { fileName: "doc.pdf" } },
                        },
                      },
                    },
                  ],
                },
              },
            ],
          },
        },
      ],
      slug: "test-slug",
    };

    render(<DropdownFormWithContent data={data as any} />);

    const [stateBtn, medicaidBtn, languageBtn] = screen.getAllByRole("button", {
      name: /select/i,
    });
    fireEvent.click(stateBtn);
    fireEvent.click(screen.getByText("California"));
    fireEvent.click(medicaidBtn);
    fireEvent.click(screen.getByText("Yes"));
    fireEvent.click(languageBtn);
    fireEvent.click(screen.getByText("English"));

    const otherWaysTab = screen.getByRole("tab", { name: /Other ways/i });
    fireEvent.click(otherWaysTab);

    const pdfLink = screen.getByText("PDF Action").closest("a");
    expect(pdfLink).toHaveAttribute("href", "/resources/documents/doc.pdf");
  });
});
