// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import type { Records } from "@/lib/streak/records";
import { recordRows, RecordsPanel } from "./RecordsPanel";

afterEach(cleanup);

const NONE: Records = { longestStreak: null, biggestVault: null, totalDepositedCents: null, busiestNight: null, hardestSurvived: null };
const ALL: Records = {
  longestStreak: { nights: 14, startDate: "2027-01-05", running: true },
  biggestVault: { cycleNumber: 2, amountCents: 4_250 },
  totalDepositedCents: 9_900,
  busiestNight: { gameDate: "2027-01-09", players: 412 },
  hardestSurvived: { gameDate: "2027-01-12", passRate: 0.61, threshold: 0.6 },
};

describe("recordRows", () => {
  it("pins the copy of every record", () => {
    expect(recordRows(ALL)).toEqual([
      { label: "Longest world streak", figure: "14 nights", caption: "Still running, since Jan 5, 2027." },
      { label: "Biggest Vault", figure: "$42.50", caption: "Cycle 2. $99 deposited in all." },
      { label: "Busiest night", figure: "412 players", caption: "Jan 9, 2027." },
      { label: "Hardest night survived", figure: "61%", caption: "Against a line of 60%, Jan 12, 2027." },
    ]);
  });

  it("words an ended streak and the singulars", () => {
    const rows = recordRows({ ...NONE, longestStreak: { nights: 1, startDate: "2027-01-05", running: false }, busiestNight: { gameDate: "2027-01-09", players: 1 } });
    expect(rows).toEqual([
      { label: "Longest world streak", figure: "1 night", caption: "From Jan 5, 2027, until Cynic won." },
      { label: "Busiest night", figure: "1 player", caption: "Jan 9, 2027." },
    ]);
  });

  it("leaves rows with no data out", () => {
    expect(recordRows(NONE)).toEqual([]);
    expect(recordRows({ ...NONE, biggestVault: { cycleNumber: 1, amountCents: 200 } })).toEqual([{ label: "Biggest Vault", figure: "$2", caption: "Cycle 1." }]);
  });

  it("uses no em dash", () => {
    expect(JSON.stringify(recordRows(ALL))).not.toContain(String.fromCodePoint(0x2014));
  });
});

describe("RecordsPanel", () => {
  it("renders a labelled panel with a row per record", () => {
    render(<RecordsPanel records={ALL} />);
    const panel = screen.getByRole("region", { name: "Records" });
    expect(panel.querySelectorAll("dt")).toHaveLength(4);
    expect(panel.textContent).toContain("Hardest night survived61%Against a line of 60%, Jan 12, 2027.");
  });

  it("renders nothing with no records", () => {
    const { container } = render(<RecordsPanel records={NONE} />);
    expect(container.innerHTML).toBe("");
  });
});
