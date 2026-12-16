/**
 * The v3 noir palette (docs/UI_GUIDELINES.md v3). The roles keep their v2 names so no component
 * changes: "mint" is the brass brand and "good" accent, "tangerine" the oxblood action and warning
 * accent. `src/app/tokens.css` declares each of these as `--fs-color-<kebab-name>`; a test keeps
 * the two identical and checks text contrast.
 */
export const PALETTE = {
  groundTop: "#1C1C21",
  groundBottom: "#131316",
  groundDeep: "#0B0B0D",
  surface: "rgba(255,255,255,0.05)",
  surfaceStrong: "rgba(255,255,255,0.09)",
  surfaceBorder: "rgba(255,255,255,0.14)",
  mint: "#D4B46C",
  mintLight: "#E8CF95",
  mintDark: "#B8974F",
  onMint: "#16130C",
  tangerine: "#C85A4A",
  tangerineLight: "#E08876",
  onTangerine: "#120706",
  text: "#F8F6F2",
  textMuted: "#A8A39A",
  error: "#F0A69A",
  errorSurface: "rgba(200,90,74,0.16)",
  meterSurface: "#1F1F25",
  tangerinePale: "#E9A598",
  // Ink's four inks (T250): luminance about 0.16, 0.38, 0.68 and 0.01, so they differ in lightness too.
  inkRed: "#D42A2A",
  inkBlue: "#5AA9FF",
  inkYellow: "#FFD21F",
  inkBlack: "#141414",
} as const;

/** The brass tint at the bright end of the highlight surface's gradient (`--fs-gradient-highlight`). */
export const HIGHLIGHT_TINT = "rgba(212,180,108,0.14)";

/** The gauge meter's tints and glows, as tokens.css declares them (`--fs-tint-*`, `--fs-glow-*`). */
export const METER_TINTS = {
  "tint-mint": "rgba(212,180,108,0.14)",
  "tint-tangerine": "rgba(219,124,107,0.16)",
  "glow-mint": "rgba(212,180,108,0.16)",
  "glow-tangerine": "rgba(200,90,74,0.22)",
} as const;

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
// Text sits on the ground (lightest at the top of its gradient) or on a translucent surface over it.
const surfaceOnTop = composite(P.surfaceStrong, P.groundTop);
// The highlight surface's brightest end (see --fs-gradient-highlight), and a hovered secondary button.
const highlightOnTop = composite(HIGHLIGHT_TINT, P.groundTop);
const hoverOnTop = composite(P.surfaceBorder, P.groundTop);
const errorOnTop = composite(P.errorSurface, P.groundTop);
// The gauge: its surface at the brightest point of each state's glow, and each state's pill.
const T = METER_TINTS;
const mintGlowOnMeter = composite(T["glow-mint"], P.meterSurface);
const tangerineGlowOnMeter = composite(T["glow-tangerine"], P.meterSurface);
const mintPill = composite(T["tint-mint"], mintGlowOnMeter);
const tangerinePill = composite(T["tint-tangerine"], tangerineGlowOnMeter);

/** Every text-on-background pair the UI uses, with the WCAG minimum it must meet. */
export const TEXT_PAIRS = [
  { name: "body text on the ground", text: P.text, background: P.groundTop, min: 4.5 },
  { name: "muted text on the ground", text: P.textMuted, background: P.groundTop, min: 4.5 },
  { name: "body text on a surface", text: P.text, background: surfaceOnTop, min: 4.5 },
  { name: "muted text on a surface", text: P.textMuted, background: surfaceOnTop, min: 4.5 },
  { name: "mint text on the ground", text: P.mint, background: P.groundTop, min: 4.5 },
  { name: "mint text on a surface", text: P.mint, background: surfaceOnTop, min: 4.5 },
  { name: "error text on a surface", text: P.error, background: surfaceOnTop, min: 4.5 },
  { name: "button text on tangerine", text: P.onTangerine, background: P.tangerine, min: 4.5 },
  { name: "button text on light tangerine", text: P.onTangerine, background: P.tangerineLight, min: 4.5 },
  { name: "text on mint", text: P.onMint, background: P.mintDark, min: 4.5 },
  { name: "body text on the highlight surface", text: P.text, background: highlightOnTop, min: 4.5 },
  { name: "muted text on the highlight surface", text: P.textMuted, background: highlightOnTop, min: 4.5 },
  { name: "mint text on the highlight surface", text: P.mint, background: highlightOnTop, min: 4.5 },
  { name: "secondary button text when hovered", text: P.text, background: hoverOnTop, min: 4.5 },
  { name: "body text on the error surface", text: P.text, background: errorOnTop, min: 4.5 },
  { name: "error text on the error surface", text: P.error, background: errorOnTop, min: 4.5 },
  { name: "header link when hovered", text: P.mintLight, background: composite(P.surface, P.groundTop), min: 4.5 },
  { name: "text on the light end of mint", text: P.onMint, background: P.mintLight, min: 4.5 },
  { name: "gauge rate above the line", text: P.mint, background: mintGlowOnMeter, min: 4.5 },
  { name: "gauge rate below the line", text: P.tangerineLight, background: tangerineGlowOnMeter, min: 4.5 },
  { name: "muted text on the gauge, above the line", text: P.textMuted, background: mintGlowOnMeter, min: 4.5 },
  { name: "muted text on the gauge, below the line", text: P.textMuted, background: tangerineGlowOnMeter, min: 4.5 },
  { name: "body text on the gauge", text: P.text, background: P.meterSurface, min: 4.5 },
  { name: "pill text above the line", text: P.mintLight, background: mintPill, min: 4.5 },
  { name: "pill text below the line", text: P.tangerinePale, background: tangerinePill, min: 4.5 },
] as const;
