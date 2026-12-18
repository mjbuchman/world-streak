// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { CYNIC_LINES } from "@/config/cynic";
import NotFound from "./not-found";

afterEach(cleanup);

describe("the not-found page (T319)", () => {
  it("has one poster heading, Cynic's line signed C., and a way back home", () => {
    render(<NotFound />);
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(screen.getByText(CYNIC_LINES.notFound)).toBeTruthy();
    expect(screen.getByText("C.")).toBeTruthy();
    expect(screen.getByRole("link", { name: "Back to home" }).getAttribute("href")).toBe("/");
  });
});
