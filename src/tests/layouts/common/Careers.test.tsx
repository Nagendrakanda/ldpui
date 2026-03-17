/**
 * @jest-environment jsdom
 */

import React from "react";
import { render } from "@testing-library/react";
import Careers from "@/layouts/common/Careers";
import { SIZE, UITexts } from "@/utils/constants";
import type { CareersData } from "@/types/careers.types";

describe("Careers layout", () => {
  const baseData: CareersData = {
    actions: [
      {
        fields: {
          url: "https://jobs.example.com/iframe",
          title: "Careers Portal",
        },
      },
    ],
  };

  it("renders iframe with URL from actions and correct attributes", () => {
    const { container } = render(<Careers data={baseData} />);

    const iframe = container.querySelector("iframe");
    expect(iframe).not.toBeNull();

    expect(iframe).toHaveAttribute("src", baseData.actions[0].fields.url);
    expect(iframe).toHaveAttribute("title", UITexts.careersIframe);
    expect(iframe).toHaveAttribute("width", SIZE.hundredPercent);
    expect(iframe).toHaveAttribute("height", String(SIZE.thirteenHundred));
    expect(iframe).toHaveAttribute("loading", "lazy");
  });

  it("falls back to empty src when actions array is empty", () => {
    const dataWithoutActions: CareersData = {
      actions: [],
    };

    const { container } = render(<Careers data={dataWithoutActions} />);

    const iframe = container.querySelector("iframe");
    expect(iframe).not.toBeNull();
    expect(iframe?.getAttribute("src") ?? "").toBe("");
  });

  it("falls back to empty src when nested fields.url is missing", () => {
    const malformedData: CareersData = {
      actions: [
        {
          // @ts-expect-error testing missing url
          fields: {},
        },
      ],
    };

    const { container } = render(<Careers data={malformedData} />);

    const iframe = container.querySelector("iframe");
    expect(iframe).not.toBeNull();
    expect(iframe?.getAttribute("src") ?? "").toBe("");
  });
});
