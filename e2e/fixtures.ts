import { test as base, expect } from "@playwright/test";

export const BACKEND = "https://portfolio-backend-1wl9.onrender.com";

/**
 * Every test runs with the network closed to anything but the built site: the contact
 * backend is answered here (health ping always; /send as the test chooses) and every
 * other outside host, api.github.com included, is refused.
 */
export const test = base.extend<{ sendStatus: { value: number } }>({
  // A fresh object per test, so one test's status never reaches another.
  // eslint-disable-next-line no-empty-pattern
  sendStatus: async ({}, use) => use({ value: 200 }),
  page: async ({ page, baseURL, sendStatus }, use) => {
    const siteOrigin = new URL(baseURL!).origin;
    await page.route(
      (url) => url.origin !== siteOrigin && url.protocol.startsWith("http"),
      (route) => {
        const url = new URL(route.request().url());
        if (url.origin === BACKEND && url.pathname === "/health") return route.fulfill({ status: 200, body: "ok" });
        if (url.origin === BACKEND && url.pathname === "/send")
          return route.fulfill({ status: sendStatus.value, body: "{}" });
        return route.abort();
      }
    );
    await use(page);
  },
});

export { expect };
