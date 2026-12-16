import type { Metadata } from "next";
import { Manrope, Oswald } from "next/font/google";
import { AccountHeader } from "@/components/AccountHeader";
import { AdSenseScript } from "@/components/AdSlot";
import { HydrationMarker } from "@/components/HydrationMarker";
import { SiteFooter } from "@/components/SiteFooter";
import { GAME_NAME, GAME_PITCH } from "@/config/game";
import "./tokens.css";
import "./globals.css";

// v3 type (docs/UI_GUIDELINES.md): Oswald, a condensed noir title face, for display; Manrope for the rest.
const displayFont = Oswald({ variable: "--fs-typeface-display", subsets: ["latin"] });
const bodyFont = Manrope({ variable: "--fs-typeface-body", subsets: ["latin"] });

export const metadata: Metadata = {
  // Pages set only their own part, for example "Sign in" becomes "Sign in | Cynic's World Streak".
  title: { default: GAME_NAME, template: `%s | ${GAME_NAME}` },
  description: GAME_PITCH,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${displayFont.variable} ${bodyFont.variable}`}>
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
