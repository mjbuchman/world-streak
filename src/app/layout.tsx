import type { Metadata } from "next";
import { Alfa_Slab_One, Big_Shoulders, Work_Sans } from "next/font/google";
import { AccountHeader } from "@/components/AccountHeader";
import { AdSenseScript } from "@/components/AdSlot";
import { HydrationMarker } from "@/components/HydrationMarker";
import { SiteFooter } from "@/components/SiteFooter";
import { GAME_NAME, GAME_PITCH } from "@/config/game";
import "./tokens.css";
import "./globals.css";

// v4 type (docs/UI_GUIDELINES.md): Alfa Slab One for the poster lines, Big Shoulders for stats and the
// wordmark, Work Sans for the rest.
const posterFont = Alfa_Slab_One({ variable: "--fs-typeface-poster", weight: "400", subsets: ["latin"] });
// next/font has no fallback metrics for Big Shoulders, so it would warn on every build.
const displayFont = Big_Shoulders({
  variable: "--fs-typeface-display",
  weight: ["800", "900"],
  subsets: ["latin"],
  adjustFontFallback: false,
});
const bodyFont = Work_Sans({ variable: "--fs-typeface-body", weight: ["400", "500", "700"], subsets: ["latin"] });

export const metadata: Metadata = {
  // Pages set only their own part, for example "Sign in" becomes "Sign in | Cynic's World Streak".
  title: { default: GAME_NAME, template: `%s | ${GAME_NAME}` },
  description: GAME_PITCH,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${posterFont.variable} ${displayFont.variable} ${bodyFont.variable}`}>
      <body>
        <HydrationMarker />
        <AccountHeader />
        {children}
        <SiteFooter />
        <AdSenseScript />
      </body>
    </html>
  );
}
