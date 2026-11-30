import type { NextConfig } from "next";
import { securityHeaders } from "./src/config/securityHeaders";

const nextConfig: NextConfig = {
  // `npm run test:e2e:local` builds into its own folder (E2E_DIST_DIR), so its dev server can run
  // alongside a developer's `npm run dev`, which Next.js otherwise refuses for one folder.
  distDir: process.env.E2E_DIST_DIR || ".next",
  async headers() {
    const headers = securityHeaders({
      supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL,
      dev: process.env.NODE_ENV !== "production",
    });
    return [{ source: "/:path*", headers }];
  },
};

export default nextConfig;
