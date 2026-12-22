// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

const reloadPage = vi.hoisted(() => vi.fn());
vi.mock("@/lib/reloadPage", () => ({ reloadPage }));

import PlayError from "./error";

afterEach(() => {
  cleanup();
  reloadPage.mockReset();
});

describe("/play error page", () => {
  it("says calmly that the challenge could not be loaded, never with the error's own text", () => {
    render(<PlayError />);
    expect(screen.getByRole("alert").textContent).toBe("Today's challenge could not be loaded. Your attempt is safe. Please try again.");
  });

  it("reloads the whole page, so it cannot loop on stale client state (T344)", async () => {
    render(<PlayError />);
    await userEvent.click(screen.getByRole("button", { name: "Reload" }));
    expect(reloadPage).toHaveBeenCalledTimes(1);
  });
});
