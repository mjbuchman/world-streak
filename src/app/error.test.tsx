// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { CYNIC_LINES } from "@/config/cynic";
import ErrorPage from "./error";

afterEach(cleanup);

describe("the error page (T319)", () => {
  it("has one poster heading, Cynic's line signed C., a retry and a way back home", () => {
    const retry = vi.fn();
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    render(<ErrorPage error={new Error("boom")} retry={retry} />);
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(screen.getByText(CYNIC_LINES.pageError)).toBeTruthy();
    expect(screen.getByText("C.")).toBeTruthy();
    expect(screen.getByRole("link", { name: "Back to home" }).getAttribute("href")).toBe("/");
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(retry).toHaveBeenCalledOnce();
  });

  it("never shows the error's own message to the visitor", () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    render(<ErrorPage error={new Error("secret stack detail")} retry={() => undefined} />);
    expect(screen.queryByText(/secret stack detail/)).toBeNull();
  });
});
