import { afterEach, describe, expect, it, vi } from "vitest";
import type { EditState } from "@/lib/adminEdit";
import type { ToolState } from "@/lib/localTools";

const saveGameDayEdit = vi.hoisted(() => vi.fn<(db: unknown, form: FormData) => Promise<EditState>>());
const markPaid = vi.hoisted(() => vi.fn<(db: unknown, form: FormData) => Promise<EditState>>());
const vaultSaves = vi.hoisted(() => ({
  saveVaultLadder: vi.fn<(db: unknown, form: FormData) => Promise<EditState>>(),
  setCycleCharity: vi.fn<(db: unknown, form: FormData) => Promise<EditState>>(),
  recordDonation: vi.fn<(db: unknown, form: FormData) => Promise<EditState>>(),
}));
const runLocalTool = vi.hoisted(() =>
  vi.fn<(caller: unknown, db: unknown, form: FormData, now: Date, data: unknown, playerId: string | null) => Promise<ToolState>>(),
);
const readPlayerId = vi.hoisted(() => vi.fn<() => string | null>(() => "player-1"));
const cookieJar = vi.hoisted(() => ({ kind: "cookies" }));
const devData = vi.hoisted(() => ({ kind: "dev data" }));
const supabaseDevData = vi.hoisted(() => vi.fn(() => devData));
const localToolsEnabled = vi.hoisted(() => vi.fn(() => true));
const createSupabaseAdminClient = vi.hoisted(() => vi.fn(() => serviceClient));
const revalidatePath = vi.hoisted(() => vi.fn());
const sessionClient = vi.hoisted(() => ({ kind: "session" }));
const serviceClient = vi.hoisted(() => ({ kind: "service" }));
vi.mock("next/cache", () => ({ revalidatePath }));
vi.mock("next/headers", () => ({ cookies: async () => cookieJar }));
vi.mock("@/lib/player", () => ({ readPlayerId }));
vi.mock("@/lib/supabase/server", () => ({ createSupabaseServerClient: vi.fn(async () => sessionClient) }));
vi.mock("@/lib/supabase/admin", () => ({ createSupabaseAdminClient }));
vi.mock("@/lib/adminEdit", () => ({ saveGameDayEdit }));
vi.mock("@/lib/draw", () => ({ drawCycle: vi.fn(), markPaid }));
vi.mock("@/lib/localTools", () => ({ localToolsEnabled, runLocalTool, supabaseDevData }));
vi.mock("@/lib/adminVault", () => vaultSaves);

import {
  localToolAction,
  markPaidAction,
  recordDonationAction,
  saveGameDayAction,
  saveVaultLadderAction,
  setCycleCharityAction,
} from "./actions";

describe.each([
  ["saveVaultLadderAction", saveVaultLadderAction, vaultSaves.saveVaultLadder],
  ["setCycleCharityAction", setCycleCharityAction, vaultSaves.setCycleCharity],
  ["recordDonationAction", recordDonationAction, vaultSaves.recordDonation],
] as const)("%s (T290, T291)", (_name, action, save) => {
  it("saves as the signed-in caller and refreshes /admin/vault, only on success", async () => {
    const form = new FormData();
    save.mockResolvedValueOnce({ ok: true, message: "Saved." });
    expect(await action(null, form)).toEqual({ ok: true, message: "Saved." });
    expect(save).toHaveBeenCalledWith(sessionClient, form);
    expect(revalidatePath).toHaveBeenCalledWith("/admin/vault");
    revalidatePath.mockClear();
    save.mockResolvedValueOnce({ ok: false, message: "No." });
    expect(await action(null, form)).toEqual({ ok: false, message: "No." });
    expect(revalidatePath).not.toHaveBeenCalled();
  });
});

afterEach(() => {
  vi.clearAllMocks();
  localToolsEnabled.mockReturnValue(true);
});

describe("saveGameDayAction", () => {
  it("saves as the signed-in caller and refreshes /admin", async () => {
    saveGameDayEdit.mockResolvedValue({ ok: true, message: "Saved Nov 12, 2026." });
    const form = new FormData();
    expect(await saveGameDayAction(null, form)).toEqual({ ok: true, message: "Saved Nov 12, 2026." });
    expect(saveGameDayEdit).toHaveBeenCalledWith(sessionClient, form);
    expect(revalidatePath).toHaveBeenCalledWith("/admin");
  });

  it("passes a refusal on without refreshing", async () => {
    saveGameDayEdit.mockResolvedValue({ ok: false, message: "Only admins can edit game days." });
    expect(await saveGameDayAction(null, new FormData())).toEqual({ ok: false, message: "Only admins can edit game days." });
    expect(revalidatePath).not.toHaveBeenCalled();
  });
});

describe("markPaidAction", () => {
  it("marks paid as the signed-in caller and refreshes /admin/draw", async () => {
    markPaid.mockResolvedValue({ ok: true, message: "Cycle 1 marked paid." });
    const form = new FormData();
    expect(await markPaidAction(null, form)).toEqual({ ok: true, message: "Cycle 1 marked paid." });
    expect(markPaid).toHaveBeenCalledWith(sessionClient, form);
    expect(revalidatePath).toHaveBeenCalledWith("/admin/draw");
  });

  it("passes a failed result on without refreshing", async () => {
    markPaid.mockResolvedValue({ ok: false, message: "Unknown cycle." });
    expect(await markPaidAction(null, new FormData())).toEqual({ ok: false, message: "Unknown cycle." });
    expect(revalidatePath).not.toHaveBeenCalled();
  });
});

describe("localToolAction", () => {
  it("runs the tool with the caller's client, the service role and this browser's player, then refreshes /admin", async () => {
    runLocalTool.mockResolvedValue({ ok: true, message: "Done." });
    const form = new FormData();
    expect(await localToolAction(null, form)).toEqual({ ok: true, message: "Done." });
    expect(readPlayerId).toHaveBeenCalledWith(cookieJar);
    expect(runLocalTool).toHaveBeenCalledWith(sessionClient, serviceClient, form, expect.any(Date), devData, "player-1");
    expect(supabaseDevData).toHaveBeenCalledWith(serviceClient);
    expect(revalidatePath).toHaveBeenCalledWith("/admin");
  });

  it("refuses without the local Supabase before making a service-role client", async () => {
    localToolsEnabled.mockReturnValue(false);
    expect(await localToolAction(null, new FormData())).toEqual({ ok: false, message: "Local tools work only with the local Supabase." });
    expect(createSupabaseAdminClient).not.toHaveBeenCalled();
    expect(runLocalTool).not.toHaveBeenCalled();
  });

  it("passes a refusal on without refreshing", async () => {
    runLocalTool.mockResolvedValue({ ok: false, message: "Only admins can use local tools." });
    expect(await localToolAction(null, new FormData())).toEqual({ ok: false, message: "Only admins can use local tools." });
    expect(revalidatePath).not.toHaveBeenCalled();
  });
});
