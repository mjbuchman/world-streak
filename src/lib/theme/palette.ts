/**
 * The v4 blackout-red poster palette (docs/UI_GUIDELINES.md v4). `src/app/tokens.css` declares each
 * of these as `--fs-color-<kebab-name>`; a test keeps the two identical and checks text contrast.
 * The v2 role names (`--fs-color-mint*`, `--fs-color-tangerine*`) live on in tokens.css only as
 * aliases of cream and red until each page is restyled (see DECISIONS, T308).
 */
export const PALETTE = {
  ground: "#0C0C0C",
  surface: "rgba(255,255,255,0.05)",
  surfaceStrong: "rgba(255,255,255,0.09)",
  surfaceBorder: "rgba(255,255,255,0.14)",
  panel: "rgba(0,0,0,0.35)",
  cream: "#EDE6D6",
  creamLight: "#FFF8EA",
  creamDark: "#CFC6B2",
  text: "#D9D2C3",
  textMuted: "#9A9387",
  label: "#8A8378",
  quote: "#B5AE9F",
  border: "#2A2A2A",
  borderHeader: "#222222",
  borderSoft: "#1E1E1E",
  pip: "#6E6860",
  track: "#141414",
  red: "#E5322B",
  redLight: "#FF6B63",
  redPale: "#F49A94",
  onRed: "#050505",
  // Cynic's monocle, and nothing else (a test keeps it inside CynicFace).
  monocle: "#FFC800",
  error: "#F0A69A",
  errorSurface: "rgba(229,50,43,0.16)",
  // Ink's four inks (T250): luminance about 0.16, 0.38, 0.68 and 0.01, so they differ in lightness too.
  inkRed: "#D42A2A",
  inkBlue: "#5AA9FF",
  inkYellow: "#FFD21F",
  inkBlack: "#141414",
  // Ink's board, outline and dark label keep their v3 values: the game's look does not follow the accent.
  inkBoard: "#1F1F25",
  inkOutline: "#F8F6F2",
  inkOnLight: "#16130C",
} as const;

/** The red tint at the bright end of the highlight surface's gradient (`--fs-gradient-highlight`). */
export const HIGHLIGHT_TINT = "rgba(229,50,43,0.10)";

/** The gauge meter's tints and glows, as tokens.css declares them (`--fs-tint-*`, `--fs-glow-*`). */
export const METER_TINTS = {
  "tint-mint": "rgba(237,230,214,0.08)",
  "tint-tangerine": "rgba(229,50,43,0.16)",
  "glow-mint": "rgba(237,230,214,0.08)",
  "glow-tangerine": "rgba(229,50,43,0.22)",
} as const;

/** The red tint at the bottom of the poster meter panel's gradient (`--fs-meter-panel`), its lightest point. */
export const METER_PANEL_TINT = "rgba(229,50,43,0.06)";

type Rgba = { r: number; g: number; b: number; a: number };

function parse(color: string): Rgba {
  const hex = /^#([0-9a-f]{6})$/i.exec(color);
  if (hex) {
    const n = Number.parseInt(hex[1], 16);
    return { r: n >> 16, g: (n >> 8) & 255, b: n & 255, a: 1 };
  }
  const rgba = /^rgba\((\d+),\s*(\d+),\s*(\d+),\s*([\d.]+)\)$/.exec(color);
  if (rgba) return { r: Number(rgba[1]), g: Number(rgba[2]), b: Number(rgba[3]), a: Number(rgba[4]) };
  throw new Error(`Unsupported colour: ${color}`);
}

const toHex = ({ r, g, b }: Rgba) => `#${[r, g, b].map((v) => v.toString(16).padStart(2, "0")).join("")}`;

/** The opaque colour seen when `top` (possibly translucent) is laid over the opaque `bottom`. */
export function composite(top: string, bottom: string): string {
  const t = parse(top);
  const b = parse(bottom);
  const mix = (front: number, back: number) => Math.round(front * t.a + back * (1 - t.a));
  return toHex({ r: mix(t.r, b.r), g: mix(t.g, b.g), b: mix(t.b, b.b), a: 1 });
}

/** The WCAG 2 relative luminance of an opaque colour, 0 (black) to 1 (white). */
export function luminance(color: string): number {
  const { r, g, b } = parse(color);
  const channel = (v: number) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

/** The WCAG 2 contrast ratio between two opaque colours. */
export function contrastRatio(a: string, b: string): number {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (light + 0.05) / (dark + 0.05);
}

const P = PALETTE;
// Text sits on the ground, on a dark panel over it, or on a lighter translucent surface over it.
const onSurface = composite(P.surfaceStrong, P.ground);
const onPanel = composite(P.panel, P.ground);
const highlight = composite(HIGHLIGHT_TINT, P.ground);
const hovered = composite(P.surfaceBorder, P.ground);
const errorSurface = composite(P.errorSurface, P.ground);
// The gauge: its track at the brightest point of each state's glow, and each state's pill.
const T = METER_TINTS;
const creamGlowOnTrack = composite(T["glow-mint"], P.track);
const redGlowOnTrack = composite(T["glow-tangerine"], P.track);
const creamPill = composite(T["tint-mint"], creamGlowOnTrack);
const redPill = composite(T["tint-tangerine"], redGlowOnTrack);
const meterPanel = composite(METER_PANEL_TINT, P.ground);

/**
 * Every text-on-background pair the UI uses, with the WCAG minimum it must meet. Pairs at 3:1 are
 * large-text pairs only (at least 24 px, or 18.66 px bold): the poster headlines and the red
 * button's label.
 */
export const TEXT_PAIRS = [
  { name: "cream text on the ground", text: P.cream, background: P.ground, min: 4.5 },
  { name: "body text on the ground", text: P.text, background: P.ground, min: 4.5 },
  { name: "muted text on the ground", text: P.textMuted, background: P.ground, min: 4.5 },
  { name: "label text on the ground", text: P.label, background: P.ground, min: 4.5 },
  { name: "label text on a panel", text: P.label, background: onPanel, min: 4.5 },
  { name: "Cynic's line on the ground", text: P.quote, background: P.ground, min: 4.5 },
  // Blackout red reaches about 4.49:1 on the ground: large text only. Small red text uses light red.
  { name: "red text on the ground (large text)", text: P.red, background: P.ground, min: 3 },
  { name: "light red text on the ground", text: P.redLight, background: P.ground, min: 4.5 },
  { name: "body text on a surface", text: P.text, background: onSurface, min: 4.5 },
  { name: "muted text on a surface", text: P.textMuted, background: onSurface, min: 4.5 },
  { name: "cream text on a surface", text: P.cream, background: onSurface, min: 4.5 },
  { name: "error text on a surface", text: P.error, background: onSurface, min: 4.5 },
  { name: "dark text on the red button", text: P.onRed, background: P.red, min: 4.5 },
  { name: "dark text on light red", text: P.onRed, background: P.redLight, min: 4.5 },
  { name: "dark text on cream", text: P.ground, background: P.creamDark, min: 4.5 },
  { name: "dark text on light cream", text: P.ground, background: P.creamLight, min: 4.5 },
  { name: "cream headline on the red banner (large text)", text: P.cream, background: P.red, min: 3 },
  { name: "body text on the highlight surface", text: P.text, background: highlight, min: 4.5 },
  { name: "muted text on the highlight surface", text: P.textMuted, background: highlight, min: 4.5 },
  { name: "secondary button text when hovered", text: P.text, background: hovered, min: 4.5 },
  { name: "body text on the error surface", text: P.text, background: errorSurface, min: 4.5 },
  { name: "error text on the error surface", text: P.error, background: errorSurface, min: 4.5 },
  { name: "header link when hovered", text: P.creamLight, background: composite(P.surface, P.ground), min: 4.5 },
  { name: "gauge rate above the line", text: P.cream, background: creamGlowOnTrack, min: 4.5 },
  { name: "gauge rate below the line", text: P.redLight, background: redGlowOnTrack, min: 4.5 },
  { name: "muted text on the gauge, above the line", text: P.textMuted, background: creamGlowOnTrack, min: 4.5 },
  { name: "muted text on the gauge, below the line", text: P.textMuted, background: redGlowOnTrack, min: 4.5 },
  { name: "body text on the gauge", text: P.text, background: P.track, min: 4.5 },
  { name: "pill text above the line", text: P.creamLight, background: creamPill, min: 4.5 },
  { name: "pill text below the line", text: P.redPale, background: redPill, min: 4.5 },
  // The poster meter panel (T312), at the lightest point of its gradient.
  { name: "label text on the meter panel", text: P.label, background: meterPanel, min: 4.5 },
  { name: "muted text on the meter panel", text: P.textMuted, background: meterPanel, min: 4.5 },
  { name: "light red text on the meter panel", text: P.redLight, background: meterPanel, min: 4.5 },
  { name: "cream text on the meter panel", text: P.cream, background: meterPanel, min: 4.5 },
] as const;
