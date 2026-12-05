import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import AboutClient from "../AboutClient";

const DEPARTMENTS = [
  "Supermarket",
  "24-hour Express",
  "Fuel Forecourt",
  "Nxiba Clothing",
];

describe("AboutClient", () => {
  it("renders the Spargs story without a stakeholder section", () => {
    render(<AboutClient />);

    expect(
      screen.queryByRole("heading", { name: "Our Stakeholders" }),
    ).toBeNull();
    expect(
      screen.getByRole("heading", { level: 1, name: "Your local Spargs" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "More for the everyday" }),
    ).toBeInTheDocument();
    for (const name of DEPARTMENTS) {
      expect(screen.getByRole("heading", { name })).toBeInTheDocument();
    }
  });
});
