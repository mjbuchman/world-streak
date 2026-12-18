import { expect, test, type Page } from "@playwright/test";

/** Collects every CSP violation the page reports, from the console and from the DOM event. */
async function watchCspViolations(page: Page): Promise<string[]> {
  const violations: string[] = [];
  page.on("console", (message) => {
    if (/Content Security Policy/i.test(message.text())) violations.push(message.text());
  });
  await page.exposeFunction("reportCspViolation", (text: string) => violations.push(text));
  await page.addInitScript(() => {
    document.addEventListener("securitypolicyviolation", (event) => {
      (window as unknown as { reportCspViolation: (text: string) => void }).reportCspViolation(
        `${event.violatedDirective} blocked ${event.blockedURI}`,
      );
    });
  });
  return violations;
}

test("every page is served with the security headers (T271)", async ({ page }) => {
  const response = await page.goto("/");
  const headers = response!.headers();
  expect(headers["x-frame-options"]).toBe("DENY");
  expect(headers["x-content-type-options"]).toBe("nosniff");
  expect(headers["referrer-policy"]).toBe("strict-origin-when-cross-origin");
  expect(headers["permissions-policy"]).toBe("camera=(), microphone=(), geolocation=()");
  const csp = headers["content-security-policy"];
  expect(csp).toContain("frame-ancestors 'none'");
  expect(csp).toContain("object-src 'none'");
  expect(csp).toContain(new URL(process.env.NEXT_PUBLIC_SUPABASE_URL ?? "http://127.0.0.1:54321").origin);
});

test("the home, admin sign-in, play and a canvas practice page load with no CSP violation (T271)", async ({ page }) => {
  const violations = await watchCspViolations(page);
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1, name: "Humanity will fail. Prove me wrong." })).toBeVisible();
  await page.goto("/admin/signin");
  await expect(page.getByRole("button", { name: /google/i })).toBeVisible();
  await page.goto("/play");
  await expect(page.getByRole("button", { name: "Start" })).toBeVisible();
  await page.goto("/practice/stacking");
  await page.getByRole("button", { name: "Start" }).click();
  await expect(page.locator("canvas").first()).toBeVisible();
  expect(violations).toEqual([]);
});
