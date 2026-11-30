/**
 * Response headers for every route (T271), applied in `next.config.ts`.
 *
 * Scripts keep `'unsafe-inline'`: Next.js streams the page as inline scripts, and a nonce would
 * make every page dynamic. The policy still enforces the rest (framing, plugins, base tags, form
 * targets, which hosts scripts, frames and requests may reach). Recorded in docs/DECISIONS.md.
 */
export type HeaderOptions = {
  /** `NEXT_PUBLIC_SUPABASE_URL`; left out of the policy when unset. */
  supabaseUrl: string | undefined;
  /** The dev server's hot reload needs eval; a production build does not. */
  dev: boolean;
};

const GOOGLE_SIGN_IN = "https://accounts.google.com";
const TURNSTILE = "https://challenges.cloudflare.com";
// Hosts AdSense loads from (T45); ads only show once the owner sets the client id.
const ADSENSE_SCRIPTS = [
  "https://pagead2.googlesyndication.com",
  "https://partner.googleadservices.com",
  "https://tpc.googlesyndication.com",
  "https://www.googletagservices.com",
  "https://*.adtrafficquality.google",
];
const ADSENSE_FRAMES = [
  "https://googleads.g.doubleclick.net",
  "https://tpc.googlesyndication.com",
  "https://*.googlesyndication.com",
  "https://www.google.com",
  "https://*.adtrafficquality.google",
];
const ADSENSE_IMAGES = [
  "https://pagead2.googlesyndication.com",
  "https://*.googlesyndication.com",
  "https://*.doubleclick.net",
  "https://*.google.com",
  "https://*.gstatic.com",
];
const ADSENSE_CONNECT = ["https://pagead2.googlesyndication.com", "https://*.adtrafficquality.google", "https://*.google.com"];

/** The Supabase origin and its realtime websocket form, or nothing when the URL is unset. */
function supabaseSources(url: string | undefined): { http: string[]; socket: string[] } {
  if (!url) return { http: [], socket: [] };
  const origin = new URL(url).origin;
  return { http: [origin], socket: [origin.replace(/^http/, "ws")] };
}

export function contentSecurityPolicy({ supabaseUrl, dev }: HeaderOptions): string {
  const supabase = supabaseSources(supabaseUrl);
  const directives: [string, string[]][] = [
    ["default-src", ["'self'"]],
    ["script-src", ["'self'", "'unsafe-inline'", ...(dev ? ["'unsafe-eval'"] : []), TURNSTILE, ...ADSENSE_SCRIPTS]],
    ["style-src", ["'self'", "'unsafe-inline'"]],
    ["img-src", ["'self'", "data:", "blob:", ...ADSENSE_IMAGES]],
    ["font-src", ["'self'", "data:"]],
    ["connect-src", ["'self'", ...supabase.http, ...supabase.socket, ...ADSENSE_CONNECT]],
    ["frame-src", [TURNSTILE, ...ADSENSE_FRAMES]],
    ["form-action", ["'self'", ...supabase.http, GOOGLE_SIGN_IN]],
    ["frame-ancestors", ["'none'"]],
    ["object-src", ["'none'"]],
    ["base-uri", ["'self'"]],
  ];
  return directives.map(([name, sources]) => `${name} ${sources.join(" ")}`).join("; ");
}

export function securityHeaders(options: HeaderOptions): { key: string; value: string }[] {
  return [
    { key: "X-Frame-Options", value: "DENY" },
    { key: "X-Content-Type-Options", value: "nosniff" },
    { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
    { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
    { key: "Content-Security-Policy", value: contentSecurityPolicy(options) },
  ];
}
