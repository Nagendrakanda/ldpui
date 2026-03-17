import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import ProviderDetailsModal from "@/components/member-transfer/ProviderDetailsModal";

jest.mock("next/image", () => ({
  __esModule: true,
  default: (props: any) => {
    const { fill, ...rest } = props;
    return <img {...rest} alt={props.alt ?? ""} />;
  },
}));

const provider = {
  id: "1",
  name: "Dr Jane Doe DDS",
  officeNumber: "100",
  officeName: "Happy Dental",
  officeAddress1: "123 Main St",
  officeCity: "Irvine",
  officeState: "CA",
  officeZip: "92618",
  contactPhone: "8005551212",
  acceptingNewPatients: true,
  distanceMiles: "4.5",
  providerNumber: "P-123",
  providerNpi: "NPI-123",
  providerId: "PR-99",
  rawProvider: {
    contactExt: "44",
    officeEmail: "office@example.com",
    officeWebsite: "https://example.com/office",
    officeHours: {
      monday: { start_time: "08:00", end_time: "16:00" },
      sunday: { start_time: "", end_time: "" },
    },
    extendedHours: "After 5 PM",
    officeCounty: "Orange",
    teledentistry: true,
    platinumOffice: false,
    gender: "Female",
    licenseNumber: "LIC-100",
    boardCertification: ["Board A", "Board B"],
    providerSpecialties: ["Orthodontics"],
    race: ["Asian"],
    ethnicity: ["Hispanic"],
    wheelchairAccess: true,
    wheelchairAccessParking: true,
    wheelchairAccessExterior: false,
    wheelchairAccessInterior: true,
    wheelchairAccessRestroom: true,
    wheelchairAccessExamRoom: false,
    wheelchairAccessEquipment: true,
    publicTransportAccess: false,
    treatPregnant: true,
    treat0To3Years: true,
    specialNeedsBoolean: true,
    specialNeeds: ["Sensory support"],
    languages: ["English", "Spanish"],
    officeLanguages: ["English"],
    culturalCompetency: true,
    memberAgeYearMin: 0,
    memberAgeYearMax: 999,
  },
};

describe("ProviderDetailsModal", () => {
  it("does not render when closed", () => {
    const { container } = render(
      <ProviderDetailsModal
        isOpen={false}
        provider={provider as any}
        onClose={jest.fn()}
      />,
    );
    expect(container.firstChild).toBeNull();
  });

  it("renders provider details, icons and website link", () => {
    render(
      <ProviderDetailsModal
        isOpen
        provider={provider as any}
        onClose={jest.fn()}
        acceptingIconUrl="https://cdn/ok.png"
        notAcceptingIconUrl="https://cdn/no.png"
      />,
    );

    expect(screen.getByText("Dr Jane Doe DDS")).toBeInTheDocument();
    expect(screen.getByText("Happy Dental")).toBeInTheDocument();
    expect(screen.getByText(/123 Main St/)).toBeInTheDocument();
    expect(screen.getByText(/\(800\) 555-1212/)).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "https://example.com/office" }),
    ).toHaveAttribute("href", "https://example.com/office");
    expect(screen.getAllByRole("presentation").length).toBeGreaterThan(0);
  });

  it("calls onClose via overlay, close button and Escape key", () => {
    const onClose = jest.fn();
    render(
      <ProviderDetailsModal
        isOpen
        provider={provider as any}
        onClose={onClose}
      />,
    );

    fireEvent.click(screen.getAllByLabelText(/close/i)[0]);
    fireEvent.click(screen.getAllByLabelText(/close/i)[1]);
    fireEvent.keyDown(document, { key: "Escape" });
    expect(onClose).toHaveBeenCalledTimes(3);
  });

  it("renders fallback text for missing optional values", () => {
    render(
      <ProviderDetailsModal
        isOpen
        provider={{
          ...provider,
          acceptingNewPatients: false,
          distanceMiles: "",
          rawProvider: {
            officeHours: {},
            boardCertification: [],
            providerSpecialties: "",
            race: "",
            ethnicity: "",
            languages: "",
            officeLanguages: "",
            memberAgeYearMin: undefined,
            memberAgeYearMax: undefined,
          },
        } as any}
        onClose={jest.fn()}
      />,
    );

    expect(screen.getByText(/Not Accepting/i)).toBeInTheDocument();
    expect(screen.getAllByText(/N\/A/i).length).toBeGreaterThan(0);
  });
});
