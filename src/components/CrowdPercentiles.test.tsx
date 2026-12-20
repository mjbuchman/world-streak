// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { CrowdPercentiles } from "./CrowdPercentiles";

afterEach(cleanup);

describe("CrowdPercentiles", () => {
  it("shows a line per game in the order given", () => {
    render(
      <CrowdPercentiles
        percentiles={[
          { challenge: "flash-count", percentile: 72 },
          { challenge: "stacking", percentile: 0 },
        ]}
        dayOpen={false}
      />,
    );
    expect(screen.getByRole("heading", { name: "Against tonight's crowd" })).toBeTruthy();
    expect(screen.getAllByRole("listitem").map((item) => item.textContent)).toEqual([
      "You beat 72% of tonight's players at Swift Sum.",
      "Nobody scored lower at Teetering Tower. Cynic notes it.",
    ]);
  });

  it("says so far while the day is open", () => {
    render(<CrowdPercentiles percentiles={[{ challenge: "flash-count", percentile: 72 }]} dayOpen />);
    expect(screen.getByRole("listitem").textContent).toBe("You beat 72% of tonight's players so far at Swift Sum.");
  });

  it("renders nothing without a percentile", () => {
    const { container } = render(<CrowdPercentiles percentiles={[]} dayOpen />);
    expect(container.innerHTML).toBe("");
  });
});
