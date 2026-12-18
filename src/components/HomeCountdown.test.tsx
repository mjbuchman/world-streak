// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

const route = vi.hoisted(() => ({ pathname: "/" }));
vi.mock("next/navigation", () => ({ usePathname: () => route.pathname }));

import { HomeCountdown } from "./HomeCountdown";

afterEach(cleanup);

describe("HomeCountdown (T310)", () => {
  it("shows the countdown on the home page", () => {
    route.pathname = "/";
    render(<HomeCountdown />);
    expect(screen.getByRole("timer")).toBeTruthy();
  });

  it.each(["/play", "/practice", "/vault", "/history"])("shows nothing on %s", (pathname) => {
    route.pathname = pathname;
    render(<HomeCountdown />);
    expect(screen.queryByRole("timer")).toBeNull();
  });
});
