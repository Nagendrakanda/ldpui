import NewsLetter from "@/layouts/provider/NewsLetter";
import { render, screen, waitFor, fireEvent } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

jest.mock("next/link", () => {
  return ({ children, href, target, className }: any) => (
    <a href={href} target={target} className={className}>
      {children}
    </a>
  );
});

describe("Provider Newsletter Component", () => {
  const mockNewsletterData = {
    title: "Provider Newsletters",
    cards: [
      {
        fields: {
          title: "2024",
          slug: "2024",
          icons: [
            {
              fields: {
                icon: {
                  fields: {
                    file: { url: "https://example.com/pdf-icon.png" },
                    title: "PDF Icon",
                  },
                },
              },
            },
          ],
          actions: [
            {
              fields: {
                title: "Q1 2024 Newsletter",
                files: {
                  fields: {
                    file: {
                      url: "https://example.com/q1-2024.pdf",
                      fileName: "q1-2024.pdf",
                    },
                  },
                },
                isInternal: false,
              },
            },
            {
              fields: {
                title: "Q2 2024 Newsletter",
                slug: "/newsletters/q2-2024",
                files: {
                  fields: {
                    file: {
                      url: "/newsletters/q2-2024.pdf",
                      fileName: "q2-2024.pdf",
                    },
                  },
                },
                isInternal: true,
              },
            },
          ],
        },
      },
      {
        fields: {
          title: "2023",
          slug: "2023",
          icons: [],
          actions: [
            {
              fields: {
                title: "Q1 2023 Newsletter",
                files: {
                  fields: {
                    file: {
                      url: "https://example.com/q1-2023.pdf",
                      fileName: "q1-2023.pdf",
                    },
                  },
                },
                isInternal: false,
              },
            },
          ],
        },
      },
    ],
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("renders the component with the title", () => {
    render(<NewsLetter data={mockNewsletterData} />);
    expect(screen.getByText("Provider Newsletters")).toBeInTheDocument();
  });

  it("renders newsletter links for the selected year", () => {
    render(<NewsLetter data={mockNewsletterData} />);
    expect(screen.getByText(/Q1 2024 Newsletter/i)).toBeInTheDocument();
    expect(screen.getByText(/Q2 2024 Newsletter/i)).toBeInTheDocument();
  });

  it("shows all available years in dropdown and filters newsletters", async () => {
    const user = userEvent.setup();
    render(<NewsLetter data={mockNewsletterData} />);
    const dropdownTrigger = screen.getByRole("button");
    await user.click(dropdownTrigger);

    await waitFor(() => {
      expect(screen.getByText("2023")).toBeInTheDocument();
    });

    const year2023Button = screen.getByText("2023");
    await user.click(year2023Button);

    await waitFor(() => {
      expect(screen.getByText(/Q1 2023 Newsletter/i)).toBeInTheDocument();
      expect(
        screen.queryByText(/^Q1 2024 Newsletter$/),
      ).not.toBeInTheDocument();
    });
  });

  it("renders links with correct href and target", () => {
    render(<NewsLetter data={mockNewsletterData} />);
    const links = screen.getAllByRole("link");
    expect(links[0]).toHaveAttribute(
      "href",
      "/resources/documents/q1-2024.pdf",
    );
    expect(links[0]).toHaveAttribute("target", "_blank");
    expect(links[1]).toHaveAttribute(
      "href",
      "/resources/documents/q2-2024.pdf",
    );
    expect(links[1]).toHaveAttribute("target", "_blank");
  });

  it("renders icon with correct alt text", () => {
    render(<NewsLetter data={mockNewsletterData} />);
    // The icon alt text is set to the newsletter title, not "PDF Icon"
    // So we check for the alt text matching the newsletter action title
    const icons = [
      screen.getByAltText("Q1 2024 Newsletter"),
      screen.getByAltText("Q2 2024 Newsletter"),
    ];
    expect(icons.length).toBeGreaterThan(0);
  });

  it("handles empty cards array gracefully", () => {
    const emptyData = { title: "Provider Newsletters", cards: [] };
    render(<NewsLetter data={emptyData} />);
    expect(screen.getByText("Provider Newsletters")).toBeInTheDocument();
    // No newsletter links should be rendered
    expect(screen.queryAllByRole("link").length).toBe(0);
  });

  it("supports typeahead focus and closes dropdown on outside click", async () => {
    render(<NewsLetter data={mockNewsletterData} />);
    const dropdownTrigger = screen.getByRole("button");
    fireEvent.click(dropdownTrigger);
    const yearButtons = await screen.findAllByRole("button", { name: "2024" });
    const yearButton =
      yearButtons.find((btn) => btn !== dropdownTrigger) ?? yearButtons[0];
    dropdownTrigger.focus();
    fireEvent.keyDown(dropdownTrigger, { key: "2" });
    await waitFor(() => {
      expect(yearButton).toHaveFocus();
    });

    fireEvent.mouseDown(document.body);
    expect(screen.queryByRole("button", { name: "2023" })).toBeNull();
  });

  it("closes dropdown with Escape and selects year on Enter", async () => {
    render(<NewsLetter data={mockNewsletterData} />);
    const dropdownTrigger = screen.getByRole("button");
    fireEvent.click(dropdownTrigger);

    const year2023 = await screen.findByRole("button", { name: "2023" });
    fireEvent.keyDown(year2023, { key: "Enter" });
    expect(screen.getByText("2023")).toBeInTheDocument();

    fireEvent.click(dropdownTrigger);
    const year2024 = await screen.findByRole("button", { name: "2024" });
    fireEvent.keyDown(year2024, { key: "Escape" });
    expect(screen.getAllByRole("button", { name: "2023" }).length).toBe(1);
  });
});
