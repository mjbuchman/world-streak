// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { EditState } from "@/lib/adminForm";

const actions = vi.hoisted(() => ({
  saveVaultLadderAction: vi.fn<(previous: EditState | null, form: FormData) => Promise<EditState>>(),
  setCycleCharityAction: vi.fn<(previous: EditState | null, form: FormData) => Promise<EditState>>(),
  recordDonationAction: vi.fn<(previous: EditState | null, form: FormData) => Promise<EditState>>(),
}));
vi.mock("@/app/admin/actions", () => actions);

import { CycleCharityForm, DonationForm, SPARE_LADDER_ROWS, VaultLadderForm } from "./VaultAdminForms";

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

const sent = (action: (typeof actions)[keyof typeof actions]) => Object.fromEntries(action.mock.calls[0][1]);

describe("VaultLadderForm (T290)", () => {
  it("shows each step with spare blank rows, and sends every row", async () => {
    actions.saveVaultLadderAction.mockResolvedValue({ ok: true, message: "Ladder saved." });
    const user = userEvent.setup();
    render(
      <VaultLadderForm
        ladder={[
          { fromStreakDay: 1, amountCents: 200 },
          { fromStreakDay: 10, amountCents: 300 },
        ]}
      />,
    );
    expect(screen.getAllByLabelText(/from streak day/)).toHaveLength(2 + SPARE_LADDER_ROWS);
    await user.type(screen.getByLabelText("Step 3: from streak day"), "20");
    await user.type(screen.getByLabelText("Step 3: cents per survived day"), "400");
    await user.clear(screen.getByLabelText("Step 2: from streak day"));
    await user.clear(screen.getByLabelText("Step 2: cents per survived day"));
    await user.click(screen.getByRole("button", { name: "Save ladder" }));
    await vi.waitFor(() => expect(actions.saveVaultLadderAction).toHaveBeenCalledTimes(1));
    expect(sent(actions.saveVaultLadderAction)).toEqual({
      "day-0": "1",
      "cents-0": "200",
      "day-1": "",
      "cents-1": "",
      "day-2": "20",
      "cents-2": "400",
      "day-3": "",
      "cents-3": "",
    });
    expect((await screen.findByRole("status")).textContent).toBe("Ladder saved.");
  });
});

describe("CycleCharityForm (T291)", () => {
  it("sends the cycle, charity and note, and shows a refusal", async () => {
    actions.setCycleCharityAction.mockResolvedValue({ ok: false, message: "Enter the charity's name." });
    const user = userEvent.setup();
    render(<CycleCharityForm cycle={2} name="Food Bank" note={null} />);
    expect(screen.getByLabelText("Charity")).toHaveProperty("value", "Food Bank");
    await user.type(screen.getByLabelText("Note (optional)"), "Won the vote.");
    await user.click(screen.getByRole("button", { name: "Save cycle 2's charity" }));
    await vi.waitFor(() => expect(actions.setCycleCharityAction).toHaveBeenCalledTimes(1));
    expect(sent(actions.setCycleCharityAction)).toEqual({ cycle: "2", charity: "Food Bank", note: "Won the vote." });
    expect((await screen.findByRole("status")).textContent).toBe("Enter the charity's name.");
  });
});

describe("DonationForm (T291)", () => {
  it("starts the amount at the Vault total and sends the donation", async () => {
    actions.recordDonationAction.mockResolvedValue({ ok: true, message: "Cycle 2's donation recorded." });
    const user = userEvent.setup();
    render(<DonationForm cycle={2} totalDollars="99.50" />);
    expect(screen.getByLabelText("Amount in dollars")).toHaveProperty("value", "99.50");
    await user.type(screen.getByLabelText("Donated on (YYYY-MM-DD)"), "2027-05-10");
    await user.type(screen.getByLabelText("Receipt link (https)"), "https://example.org/r");
    await user.click(screen.getByRole("button", { name: "Record cycle 2's donation" }));
    await vi.waitFor(() => expect(actions.recordDonationAction).toHaveBeenCalledTimes(1));
    expect(sent(actions.recordDonationAction)).toEqual({ cycle: "2", donatedOn: "2027-05-10", amount: "99.50", receipt: "https://example.org/r" });
    expect((await screen.findByRole("status")).textContent).toBe("Cycle 2's donation recorded.");
  });
});
