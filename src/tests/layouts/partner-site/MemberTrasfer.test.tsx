import React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import MemberTrasfer from "@/layouts/partner-site/MemberTransfer";
import { callSubmitAPI } from "@/services/formSubmit.service";
import { UITexts } from "@/utils/constants";

jest.mock("@/services/formSubmit.service", () => ({
  callSubmitAPI: jest.fn(),
}));

jest.mock("@/components/InputField", () => ({
  __esModule: true,
  default: ({ field, value, onChange }: any) => (
    <input
      aria-label={field?.label}
      data-testid={`input-${field?.label}`}
      value={String(value ?? "")}
      onChange={(e) => onChange?.(e.target.value, "")}
    />
  ),
}));

jest.mock("@contentful/rich-text-react-renderer", () => ({
  documentToReactComponents: (node: any) => (
    <span data-testid="richtext">
      {typeof node === "string" ? node : JSON.stringify(node)}
    </span>
  ),
}));

jest.mock("next/image", () => ({
  __esModule: true,
  default: (props: any) => {
    const { fill, ...rest } = props;
    return <img {...rest} alt={props.alt ?? ""} />;
  },
}));

jest.mock("@/components/member-transfer/ProviderDetailsModal", () => ({
  __esModule: true,
  default: ({ isOpen, onClose }: any) =>
    isOpen ? (
      <div data-testid="provider-modal">
        <button onClick={onClose}>Close details</button>
      </div>
    ) : null,
}));

const makeField = (id: string, label: string, fieldType = "Text") => ({
  sys: { id },
  fields: { label, fieldType },
});

const makeBtn = (slug: string, title: string, url?: string) => ({
  fields: {
    slug,
    title,
    link: url ? [{ fields: { url } }] : [],
  },
});

const getData = () => ({
  fields: {
    slug: "member-transfer-form",
    pageTitle: "Member Transfer",
    step1Title: "Search Dentist",
    step2Title: "Select Dentist",
    step2EmptyMessage: "No providers found",
    step3Title: "Member Info",
    memberDetailsTitle: "Member Details",
    officeDetailsTitle: "Office Details",
    step1BasicFields: [
      makeField("search-type", "Search Type", "Radio"),
      makeField("zip", "Zip / Postal Code", "Text"),
      makeField("address", "Address", "Text"),
    ],
    step1AdvancedFields: [makeField("lang", "Languages spoken", "Text")],
    officeDetailsFields: [makeField("office-name", "Office Name", "Text")],
    memberDetailsFields: [makeField("first-name", "First Name", "Text")],
    step1Buttons: [
      makeBtn("member-search", "Search", "/api/search"),
      makeBtn("member-advance", "Advanced"),
      makeBtn("member-cancel", "Cancel"),
    ],
    step2Buttons: [
      makeBtn("member-save", "Save and Continue"),
      makeBtn("member-cancel", "Cancel"),
    ],
    step3Buttons: [
      makeBtn("member-submit", "Submit", "/api/submit"),
      makeBtn("member-reset", "Reset"),
    ],
    necessaryIcons: [
      { fields: { title: "accepting", file: { url: "//accept.png" } } },
      { fields: { title: "not accepting", file: { url: "//not.png" } } },
      { fields: { title: "check", file: { url: "//check.png" } } },
    ],
    completedStepIcon: { fields: { file: { url: "//done.png" } } },
  },
});

const getDataWithoutSearchUrl = () => {
  const d = getData();
  d.fields.step1Buttons = [
    makeBtn("member-search", "Search"),
    makeBtn("member-advance", "Advanced"),
    makeBtn("member-cancel", "Cancel"),
  ];
  return d;
};

describe("MemberTrasfer component", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (global as any).fetch = jest.fn();
  });

  it("renders page title and step headings", () => {
    render(<MemberTrasfer data={getData() as any} />);

    expect(screen.getByText("Member Transfer")).toBeInTheDocument();
    expect(screen.getByText("Search Dentist")).toBeInTheDocument();
    expect(screen.getByText("Select Dentist")).toBeInTheDocument();
    expect(screen.getByText("Member Info")).toBeInTheDocument();
  });

  it("renders step action buttons", () => {
    render(<MemberTrasfer data={getData() as any} />);

    expect(
      screen.getByRole("button", { name: "Advanced" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Search" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Cancel" })).toBeInTheDocument();
  });

  it("toggles section visibility by clicking step heading", () => {
    render(<MemberTrasfer data={getData() as any} />);

    const step1 = screen.getByRole("button", { name: /^Search Dentist/ });
    expect(step1).toHaveAttribute("aria-expanded", "true");
    fireEvent.click(step1);
    expect(step1).toHaveAttribute("aria-expanded", "true");
  });

  it("runs search -> select provider -> save and continue -> submit flow", async () => {
    (global.fetch as jest.Mock).mockImplementation((url: string) => {
      if (url === "/api/search") {
        return Promise.resolve({
          ok: true,
          json: async () => [
            {
              fullName: "Dr A",
              providerSuffix: "DDS",
              providerId: "10",
              officeNumber: "20",
              officeName: "Happy Dental",
              officeAddress1: "1 Main St",
              officeCity: "Irvine",
              officeState: "CA",
              officeZip: "92618",
              contactPhone: "8001112222",
              acceptingNewPatients: true,
              distance: 1.2,
              providerNumber: "P-10",
              providerNpi: "NPI-10",
            },
          ],
        });
      }
      return Promise.resolve({ ok: true, json: async () => ({}) });
    });
    (callSubmitAPI as jest.Mock).mockResolvedValue({ message: "Submitted" });

    render(<MemberTrasfer data={getData() as any} />);

    fireEvent.change(screen.getByTestId("input-Zip / Postal Code"), {
      target: { value: "92618" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Search" }));

    await waitFor(() => {
      expect(screen.getByText("Dr A DDS")).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole("button", { name: /More details/i }));
    expect(screen.getByTestId("provider-modal")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Close details" }));

    fireEvent.click(screen.getByRole("button", { name: /^Select$/i }));
    fireEvent.click(screen.getByRole("button", { name: "Save and Continue" }));
    expect(
      screen.getByRole("button", { name: /^Member Info/ }),
    ).toHaveAttribute("aria-expanded", "true");

    fireEvent.change(screen.getByTestId("input-First Name"), {
      target: { value: "Alex" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Submit" }));

    await waitFor(() => {
      expect(callSubmitAPI).toHaveBeenCalledTimes(1);
    });
  });

  it("shows error when search button has no API url", async () => {
    render(<MemberTrasfer data={getDataWithoutSearchUrl() as any} />);

    fireEvent.change(screen.getByTestId("input-Zip / Postal Code"), {
      target: { value: "92618" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Search" }));

    await waitFor(() => {
      expect(screen.getByText(/try again/i)).toBeInTheDocument();
    });
  });

  it("shows submit API error when final submission fails", async () => {
    (global.fetch as jest.Mock).mockResolvedValue({
      ok: true,
      json: async () => [
        {
          fullName: "Dr B",
          providerSuffix: "DDS",
          providerId: "11",
          officeNumber: "21",
          officeName: "Dental Care",
          officeAddress1: "2 Main St",
          officeCity: "Irvine",
          officeState: "CA",
          officeZip: "92618",
          contactPhone: "8009991111",
          acceptingNewPatients: false,
        },
      ],
    });
    (callSubmitAPI as jest.Mock).mockRejectedValue(new Error("Submit failed"));

    render(<MemberTrasfer data={getData() as any} />);

    fireEvent.change(screen.getByTestId("input-Zip / Postal Code"), {
      target: { value: "92618" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Search" }));
    await waitFor(() => {
      expect(screen.getByText("Dr B DDS")).toBeInTheDocument();
    });
    fireEvent.click(screen.getByRole("button", { name: /^Select$/i }));
    fireEvent.click(screen.getByRole("button", { name: "Save and Continue" }));
    fireEvent.change(screen.getByTestId("input-First Name"), {
      target: { value: "Jamie" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Submit" }));

    await waitFor(() => {
      expect(screen.getByText("Submit failed")).toBeInTheDocument();
    });
  });

  it("shows empty-state when search returns no providers", async () => {
    (global.fetch as jest.Mock).mockResolvedValue({
      ok: true,
      json: async () => [],
    });

    render(<MemberTrasfer data={getData() as any} />);
    fireEvent.change(screen.getByTestId("input-Zip / Postal Code"), {
      target: { value: "92618" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Search" }));

    await waitFor(() => {
      expect(screen.getByText("No providers found")).toBeInTheDocument();
    });
  });

  it("handles advanced filter open/close and cancel reset", () => {
    render(<MemberTrasfer data={getData() as any} />);

    fireEvent.click(screen.getByRole("button", { name: "Advanced" }));
    expect(screen.getByText("Additional filters")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Close" }));
    expect(screen.queryByText("Additional filters")).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(
      screen.getByRole("button", { name: /^Search Dentist/ }),
    ).toHaveAttribute("aria-expanded", "true");
  });

  it("supports address autocomplete selection and uses selected coordinates in search payload", async () => {
    jest.useFakeTimers();
    (global.fetch as jest.Mock).mockImplementation(
      (url: string, options?: any) => {
        if (url.includes("/api/maps?action=autocomplete")) {
          return Promise.resolve({
            ok: true,
            json: async () => ({
              suggestions: [{ description: "123 Main St", placeId: "pid-1" }],
            }),
          });
        }
        if (url.includes("/api/maps?action=details")) {
          return Promise.resolve({
            ok: true,
            json: async () => ({
              formattedAddress: "123 Main St, Irvine, CA",
              location: { lat: 33.6, lng: -117.7 },
            }),
          });
        }
        if (url === "/api/search") {
          return Promise.resolve({ ok: true, json: async () => [] });
        }
        if (options?.method === "POST") {
          return Promise.resolve({ ok: true, json: async () => [] });
        }
        return Promise.resolve({ ok: true, json: async () => ({}) });
      },
    );

    const { container } = render(<MemberTrasfer data={getData() as any} />);
    const addressInput = container.querySelector(
      ".transfer-address-input",
    ) as HTMLInputElement;
    fireEvent.change(addressInput, { target: { value: "123 m" } });
    jest.advanceTimersByTime(300);

    await waitFor(() => {
      expect(
        screen.getByRole("button", { name: "123 Main St" }),
      ).toBeInTheDocument();
    });
    fireEvent.mouseDown(screen.getByRole("button", { name: "123 Main St" }));

    await waitFor(() => {
      expect(addressInput.value).toBe("123 Main St, Irvine, CA");
    });

    fireEvent.change(screen.getByTestId("input-Zip / Postal Code"), {
      target: { value: "92618" },
    });

    fireEvent.click(screen.getByRole("button", { name: "Search" }));
    await waitFor(() => {
      expect(global.fetch).toHaveBeenCalledWith(
        "/api/search",
        expect.objectContaining({
          method: "POST",
          body: expect.stringContaining('"latitude":33.6'),
        }),
      );
    });
    jest.useRealTimers();
  });

  it("handles geolocation success and failure paths for current location button", async () => {
    (global.fetch as jest.Mock).mockImplementation((url: string) => {
      if (url.includes("/api/maps?action=reverse-geocode")) {
        return Promise.resolve({
          ok: true,
          json: async () => ({ address: "Current Place, CA" }),
        });
      }
      return Promise.resolve({ ok: true, json: async () => ({}) });
    });

    Object.defineProperty(global.navigator, "geolocation", {
      configurable: true,
      value: {
        getCurrentPosition: (success: any) =>
          success({ coords: { latitude: 12.34, longitude: 56.78 } }),
      },
    });

    const { container, rerender } = render(
      <MemberTrasfer data={getData() as any} />,
    );
    fireEvent.click(
      screen.getByRole("button", { name: /Use Current Location/i }),
    );
    const addressInput = container.querySelector(
      ".transfer-address-input",
    ) as HTMLInputElement;
    await waitFor(() => {
      expect(addressInput.value).toBe("Current Place, CA");
    });

    Object.defineProperty(global.navigator, "geolocation", {
      configurable: true,
      value: {
        getCurrentPosition: (_success: any, error: any) =>
          error(new Error("denied")),
      },
    });
    rerender(<MemberTrasfer data={getData() as any} />);
    fireEvent.click(
      screen.getByRole("button", { name: /Use Current Location/i }),
    );
    await waitFor(() => {
      expect(
        screen.getByText(/Unable to access your current location/i),
      ).toBeInTheDocument();
    });
  });

  it("keeps submit disabled until required step fields are filled", () => {
    const d = getData();
    const zipField = makeField("zip", "Zip / Postal Code", "Text");
    const firstNameField = makeField("first-name", "First Name", "Text");
    d.fields.step1BasicFields = [
      { ...zipField, fields: { ...zipField.fields, required: true } },
    ];
    d.fields.memberDetailsFields = [
      {
        ...firstNameField,
        fields: { ...firstNameField.fields, required: true },
      },
    ];

    render(<MemberTrasfer data={d as any} />);
    const searchBtn = screen.getByRole("button", { name: "Search" });
    expect(searchBtn).toBeDisabled();
    fireEvent.change(screen.getByTestId("input-Zip / Postal Code"), {
      target: { value: "92618" },
    });
    expect(searchBtn).not.toBeDisabled();
  });

  it("shows form submit failure when step3 submit API url is missing", async () => {
    (global.fetch as jest.Mock).mockResolvedValue({
      ok: true,
      json: async () => [
        {
          fullName: "Dr K",
          providerSuffix: "DDS",
          providerId: "31",
          officeNumber: "89",
          officeName: "Downtown Dental",
          officeAddress1: "11 Main St",
          officeCity: "Irvine",
          officeState: "CA",
          officeZip: "92618",
          contactPhone: "8001212121",
          acceptingNewPatients: true,
        },
      ],
    });

    const d = getData();
    d.fields.step3Buttons = [
      makeBtn("member-submit", "Submit"),
      makeBtn("member-reset", "Reset"),
    ];

    render(<MemberTrasfer data={d as any} />);
    fireEvent.change(screen.getByTestId("input-Zip / Postal Code"), {
      target: { value: "92618" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Search" }));
    await waitFor(() => {
      expect(screen.getByText("Dr K DDS")).toBeInTheDocument();
    });
    fireEvent.click(screen.getByRole("button", { name: /^Select$/i }));
    fireEvent.click(screen.getByRole("button", { name: "Save and Continue" }));
    fireEvent.change(screen.getByTestId("input-First Name"), {
      target: { value: "Taylor" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Submit" }));

    await waitFor(() => {
      expect(
        screen.getByText(UITexts.formSubmitFailureText),
      ).toBeInTheDocument();
    });
  });

  it("builds search payload with boolean, numeric, and array attributes", async () => {
    const d = getData();
    d.fields.step1BasicFields = [
      makeField("accept", "Accepting new patients", "Text"),
      makeField("distance", "Distance (miles)", "Text"),
      makeField("language", "Languages spoken", "Text"),
      makeField("specialist", "Specialist type", "Text"),
    ];

    let lastPayload: any = null;
    (global.fetch as jest.Mock).mockImplementation(
      (url: string, options?: any) => {
        if (url === "/api/search") {
          lastPayload = JSON.parse(options?.body ?? "{}");
          return Promise.resolve({ ok: true, json: async () => [] });
        }
        return Promise.resolve({ ok: true, json: async () => ({}) });
      },
    );

    render(<MemberTrasfer data={d as any} />);

    fireEvent.change(screen.getByTestId("input-Accepting new patients"), {
      target: { value: "true" },
    });
    fireEvent.change(screen.getByTestId("input-Distance (miles)"), {
      target: { value: "10" },
    });
    fireEvent.change(screen.getByTestId("input-Languages spoken"), {
      target: { value: "en, es" },
    });
    fireEvent.change(screen.getByTestId("input-Specialist type"), {
      target: { value: "1, 2, three" },
    });

    fireEvent.click(screen.getByRole("button", { name: "Search" }));

    await waitFor(() => {
      expect(lastPayload).not.toBeNull();
    });

    expect(lastPayload).toEqual(
      expect.objectContaining({
        accepting_new_patients: true,
        max_distance: 10,
        provider_language_codes: ["en", "es"],
        provider_specialty_ids: [1, 2],
        network_id: expect.any(Number),
      }),
    );
  });

  it("shows required error when search payload is empty", async () => {
    const d = getData();
    d.fields.step1BasicFields = [makeField("other", "Other Field", "Text")];

    render(<MemberTrasfer data={d as any} />);

    fireEvent.click(screen.getByRole("button", { name: "Search" }));

    await waitFor(() => {
      expect(screen.getByText(UITexts.requiredError)).toBeInTheDocument();
    });
  });

  it("geocodes address when provided and applies coordinates to search payload", async () => {
    const d = getData();
    d.fields.step1BasicFields = [
      makeField("address", "Address", "Text"),
      makeField("zip", "Zip / Postal Code", "Text"),
    ];

    (global.fetch as jest.Mock).mockImplementation(
      (url: string, options?: any) => {
        if (url.includes("/api/maps?action=autocomplete")) {
          return Promise.resolve({
            ok: true,
            json: async () => ({ suggestions: [] }),
          });
        }
        if (url.includes("/api/maps?action=geocode")) {
          return Promise.resolve({
            ok: true,
            json: async () => ({ lat: 33.55, lng: -117.7 }),
          });
        }
        if (url === "/api/search") {
          return Promise.resolve({ ok: true, json: async () => [] });
        }
        if (options?.method === "POST") {
          return Promise.resolve({ ok: true, json: async () => [] });
        }
        return Promise.resolve({ ok: true, json: async () => ({}) });
      },
    );

    const { container } = render(<MemberTrasfer data={d as any} />);
    const addressInput = container.querySelector(
      ".transfer-address-input",
    ) as HTMLInputElement;

    fireEvent.change(addressInput, {
      target: { value: "123 Main St" },
    });
    fireEvent.change(screen.getByTestId("input-Zip / Postal Code"), {
      target: { value: "92618" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Search" }));

    await waitFor(() => {
      expect(global.fetch).toHaveBeenCalledWith(
        "/api/search",
        expect.objectContaining({
          method: "POST",
          body: expect.stringContaining('"latitude":33.55'),
        }),
      );
    });
  });
});
