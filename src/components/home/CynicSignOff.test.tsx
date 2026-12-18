// @vitest-environment jsdom
import { readFileSync } from "node:fs";
import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { CYNIC_LINES } from "@/config/cynic";
import { CynicSignOff } from "./CynicSignOff";

afterEach(cleanup);

const css = readFileSync("src/components/home/CynicSignOff.module.css", "utf8");

describe("CynicSignOff", () => {
  it("shows Cynic's face, the opening bet and the plain C. signature", () => {
    const { container } = render(<CynicSignOff />);
    const signOff = screen.getByRole("region", { name: "A word from Cynic" });
    expect(within(signOff).getByText(CYNIC_LINES.firstVisit)).toBeTruthy();
    expect(within(signOff).getByText("C.")).toBeTruthy();
    // Built from its code point so this file passes the source tree's own dash rule.
    expect(signOff.textContent).not.toContain(String.fromCharCode(0x2014));
    const face = container.querySelector('[data-part="mouth"]')?.closest('[aria-hidden="true"]');
    expect(face).toBeTruthy();
  });

  it("signs in red slab type at a large-text size", () => {
    const rule = css.match(/\.signature \{([^}]*)\}/)?.[1] ?? "";
    expect(rule).toContain("var(--fs-font-poster)");
    expect(rule).toContain("var(--fs-color-red)");
    expect(Number(rule.match(/font-size: (\d+)px/)?.[1])).toBeGreaterThanOrEqual(24);
  });
});
