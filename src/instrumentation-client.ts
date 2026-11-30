import { z } from "zod";

// Runs in the browser before the app (Next.js). Zod's first parse probes `new Function` to
// decide whether to compile its checks; the CSP blocks eval (T271), so the probe shows up as a
// violation. Skip the probe: zod then validates without compiling, with the same results.
z.config({ jitless: true });
