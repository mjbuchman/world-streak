"use client";

import { usePathname } from "next/navigation";
import { Countdown } from "./Countdown";

/** The deadline countdown in the header bar, on the home page only (T310). */
export function HomeCountdown() {
  return usePathname() === "/" ? <Countdown /> : null;
}
