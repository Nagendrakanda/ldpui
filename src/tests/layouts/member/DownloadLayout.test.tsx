import React from "react";
import { render, screen } from "@testing-library/react";
import DownloadLayout from "@/layouts/member/DownloadLayout";
import { UITexts } from "@/utils/constants";
jest.mock("next/image", () => (props: any) => (
  <img alt="test-image" {...props} />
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

const doc = { nodeType: "document", content: [] } as any;
const makeAction = (
  title: string,
  url: string,
  iconUrl: string,
  linkTitle: string,
) => ({
  fields: {
    title,
    icon: { fields: { file: { url: iconUrl } } },
    link: [{ fields: { url, title: linkTitle } }],
  },
});
const makeData = (overrides = {}) => ({
  title: "Download our app!",
  subTitle: doc,
  primaryImage: [{ fields: { file: { url: "/desktop.png" } } }],
  secondaryImage: [{ fields: { file: { url: "/mobile.png" } } }],
  subImages: [
    { fields: { file: { url: "/appstore-badge.png" } } },
    { fields: { file: { url: "/playstore-badge.png" } } },
  ],
  actions: [
    makeAction(
      "App Store",
      "/appstore",
      "/appstore-icon.png",
      "App Store Link",
    ),
    makeAction(
      "Google Play",
      "/playstore",
      "/playstore-icon.png",
      "Play Store Link",
    ),
  ],
  ...overrides,
});

describe("DownloadLayout", () => {
  it("renders correctly with all props", () => {
    render(<DownloadLayout data={makeData()} />);
    expect(screen.getAllByText("Download our app!").length).toBeGreaterThan(0);
    // mobile device image
    expect(screen.getByAltText(UITexts.mobileApp)).toBeInTheDocument();
    expect(
      screen.getAllByRole("link", { name: UITexts.downloadAppStore })[0],
    ).toBeInTheDocument();
    expect(
      screen.getAllByRole("link", { name: UITexts.downloadGooglePlayStore })[0],
    ).toBeInTheDocument();
  });
  it("renders without images if not provided", () => {
    render(
      <DownloadLayout
        data={makeData({ primaryImage: [], secondaryImage: [] })}
      />,
    );
    expect(screen.queryByAltText(/mobile app/i)).not.toBeInTheDocument();
  });

  it("renders without actions if not provided", () => {
    render(<DownloadLayout data={makeData({ actions: [] })} />);
    expect(screen.queryByText("App Store Link")).not.toBeInTheDocument();
    expect(screen.queryByText("Play Store Link")).not.toBeInTheDocument();
  });

  it("renders with missing optional fields", () => {
    render(
      <DownloadLayout
        data={{ title: "T", primaryImage: [], secondaryImage: [], actions: [] }}
      />,
    );
    expect(screen.getAllByText("T").length).toBeGreaterThan(0);
  });

  it("renders null if no data", () => {
    const { container } = render(<DownloadLayout data={undefined as any} />);
    expect(container.firstChild).toBeNull();
  });
});
