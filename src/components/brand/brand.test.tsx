// @vitest-environment jsdom
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { CynicFace, FACE_LAYOUT, type FaceBox } from "./CynicFace";
import { Keyhole } from "./Keyhole";

afterEach(cleanup);

describe("Keyhole", () => {
  it("draws the brand keyhole geometry, hidden from screen readers", () => {
    const { container } = render(<Keyhole size={26} />);
    const svg = container.querySelector("svg")!;
    expect(svg.getAttribute("viewBox")).toBe("0 0 26 38");
    expect(svg.getAttribute("aria-hidden")).toBe("true");
    const circle = svg.querySelector("circle")!;
    expect([circle.getAttribute("cx"), circle.getAttribute("cy"), circle.getAttribute("r")]).toEqual(["13", "11", "9"]);
    expect(svg.querySelector("path")!.getAttribute("d")).toBe("M8 17 L18 17 L21 37 L5 37 Z");
  });

  it("is sized by width, keeping the keyhole's proportions", () => {
    const svg = render(<Keyhole size={14} />).container.querySelector("svg")!;
    expect([svg.getAttribute("width"), svg.getAttribute("height")]).toEqual(["14", "20"]);
  });

  it("fills with the red token by default, or the colour it is given", () => {
    const red = render(<Keyhole size={14} />).container.querySelector("svg")!;
    expect(red.getAttribute("fill")).toBe("var(--fs-color-red)");
    cleanup();
    const cream = render(<Keyhole size={14} fill="var(--fs-color-cream)" />).container.querySelector("svg")!;
    expect(cream.getAttribute("fill")).toBe("var(--fs-color-cream)");
  });

  it("glows only when asked", () => {
    const plain = render(<Keyhole size={14} />).container.querySelector("svg")!;
    const plainClass = plain.getAttribute("class");
    cleanup();
    const glowing = render(<Keyhole size={14} glow />).container.querySelector("svg")!;
    expect(glowing.getAttribute("class")).not.toBe(plainClass);
    expect(glowing.getAttribute("class")).toMatch(/glow/);
  });
});

const overlaps = (a: FaceBox, b: FaceBox) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

describe("CynicFace", () => {
  it("has two eyes, one monocle ring, one chain and one keyhole mouth, all hidden from screen readers", () => {
    const { container } = render(<CynicFace />);
    const root = container.firstElementChild!;
    expect(root.getAttribute("aria-hidden")).toBe("true");
    expect(root.querySelectorAll("[data-part='eye']")).toHaveLength(2);
    expect(root.querySelectorAll("[data-part='monocle']")).toHaveLength(1);
    expect(root.querySelectorAll("[data-part='chain'] path")).toHaveLength(1);
    expect(root.querySelector("[data-part='chain'] path")!.getAttribute("d")).toBe("M47 18 C51 26 56 32 55 46");
    expect(root.querySelectorAll("[data-part='mouth'] svg[viewBox='0 0 26 38']")).toHaveLength(1);
  });

  it("puts the keyhole below both eyes and the monocle, never behind an eye", () => {
    const { leftEye, rightEye, monocle, mouth } = FACE_LAYOUT;
    for (const eye of [leftEye, rightEye, monocle]) {
      expect(overlaps(eye, mouth)).toBe(false);
      expect(mouth.y).toBeGreaterThanOrEqual(eye.y + eye.h);
    }
    // The monocle ring frames the right eye.
    expect(monocle.x).toBeLessThanOrEqual(rightEye.x);
    expect(monocle.y).toBeLessThanOrEqual(rightEye.y);
    expect(monocle.x + monocle.w).toBeGreaterThanOrEqual(rightEye.x + rightEye.w);
    expect(monocle.y + monocle.h).toBeGreaterThanOrEqual(rightEye.y + rightEye.h);
    // Centred on it, too: the boxes are border-box, so the centres are x + w / 2 (T339).
    expect(monocle.x + monocle.w / 2).toBe(rightEye.x + rightEye.w / 2);
    expect(monocle.y + monocle.h / 2).toBe(rightEye.y + rightEye.h / 2);
    // The mouth sits between the eyes horizontally.
    expect(mouth.x + mouth.w / 2).toBeGreaterThan(leftEye.x);
    expect(mouth.x + mouth.w / 2).toBeLessThan(rightEye.x + rightEye.w);
  });

  it("places each part where the layout says", () => {
    const { container } = render(<CynicFace />);
    const [left, right] = container.querySelectorAll<HTMLElement>("[data-part='eye']");
    const mouth = container.querySelector<HTMLElement>("[data-part='mouth']")!;
    expect([left.style.left, left.style.top, left.style.width, left.style.height]).toEqual(["13px", "6px", "13px", "9px"]);
    expect([right.style.width, right.style.height]).toEqual(["10px", "10px"]);
    expect([mouth.style.left, mouth.style.top]).toEqual([`${FACE_LAYOUT.mouth.x}px`, `${FACE_LAYOUT.mouth.y}px`]);
  });
});

describe("the monocle gold", () => {
  it("is used by CynicFace and nowhere else", () => {
    const src = path.resolve(import.meta.dirname, "../..");
    const thisFile = path.resolve(import.meta.filename);
    // tokens.css defines the token; palette.ts (the token source, a .ts file) is not scanned.
    const allowed = new Set([path.join("app", "tokens.css"), path.join("components", "brand", "CynicFace.module.css")]);
    const users = readdirSync(src, { recursive: true, encoding: "utf8" })
      .filter((file) => /\.(css|tsx)$/.test(file))
      .filter((file) => path.join(src, file) !== thisFile && !allowed.has(file))
      .filter((file) => /--fs-color-monocle|#FFC800/i.test(readFileSync(path.join(src, file), "utf8")));
    expect(users).toEqual([]);
  });
});
