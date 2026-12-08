import { test, expect } from "./fixtures";

const EMAIL = "venupagadala18@gmail.com";
const HEADER_HEIGHT_MIN = 40;

test.describe("hero on a phone", () => {
  test.use({ viewport: { width: 375, height: 812 } });

  test("shows the LinkedIn and email links inside the first screen", async ({ page }) => {
    await page.goto("");
    const hero = page.locator("#about");
    for (const link of [
      hero.getByRole("link", { name: "LinkedIn", exact: true }),
      hero.getByRole("link", { name: EMAIL }),
    ]) {
      await expect(link).toBeVisible();
      const box = (await link.boundingBox())!;
      expect(box.x).toBeGreaterThanOrEqual(0);
      expect(box.x + box.width).toBeLessThanOrEqual(375);
      expect(box.y).toBeGreaterThanOrEqual(0);
      expect(box.y + box.height).toBeLessThanOrEqual(812);
    }
  });
});

test.describe("section navigation", () => {
  test("a nav link sets the hash and moves keyboard focus to the section heading", async ({ page }) => {
    await page.goto("");
    await page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "Education" }).click();
    await expect(page).toHaveURL(/#education$/);
    await expect(page.locator("#education h2")).toBeFocused();
  });

  test("a deep link to #projects lands the section below the fixed header", async ({ page }) => {
    await page.goto("#projects");
    const heading = page.getByRole("heading", { name: "Projects", level: 2 });
    await expect(heading).toBeVisible();
    const header = (await page.locator("header.site-nav").boundingBox())!;
    expect(header.height).toBeGreaterThan(HEADER_HEIGHT_MIN);
    // The section's own top edge, not just its heading, must clear the bar. Poll, because
    // web fonts arriving after the scroll move the section until the page settles.
    await expect
      .poll(async () => (await page.locator("#projects").boundingBox())!.y, {
        message: "section top is below the fixed header",
      })
      .toBeGreaterThanOrEqual(header.y + header.height);
    await expect(heading).toBeFocused();
  });
});

test.describe("a late section that fails to load", () => {
  test("renders the rest of the page and offers Try again for Projects", async ({ page }) => {
    // The Projects code is the only chunk that holds the repo card markup.
    await page.route("**/static/js/*.chunk.js", async (route) => {
      const response = await route.fetch();
      if ((await response.text()).includes("repo-card__head")) return route.abort();
      return route.fulfill({ response });
    });
    await page.goto("");

    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Contact", level: 2 })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Projects", level: 2 })).toBeVisible();
    await expect(page.getByText("Projects didn't load. Check your connection and try again")).toBeVisible();
    await expect(page.getByRole("button", { name: "Try loading Projects again" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Try loading Projects again" })).toHaveText("Try again");
  });
});

test.describe("contact form", () => {
  const fillForm = async (page: import("@playwright/test").Page) => {
    await page.goto("#contact");
    await page.getByLabel("Name", { exact: true }).fill("Test Visitor");
    await page.getByLabel("Email", { exact: true }).fill("visitor@example.com");
    await page.getByRole("textbox", { name: "Message" }).fill("Hello from the end-to-end test.");
  };

  test("a 500 response shows the in-form failure notice with a mailto link", async ({ page, sendStatus }) => {
    sendStatus.value = 500;
    await fillForm(page);
    await page.getByRole("button", { name: "Send message" }).click();

    const notice = page.getByRole("alert");
    await expect(notice).toContainText("Your message didn't send");
    await expect(notice.getByRole("link", { name: EMAIL })).toHaveAttribute("href", `mailto:${EMAIL}`);
    await expect(page.getByRole("textbox", { name: "Message" })).toHaveValue("Hello from the end-to-end test.");
  });

  test("a 200 response shows the thank-you notice and empties the form", async ({ page }) => {
    await fillForm(page);
    await page.getByRole("button", { name: "Send message" }).click();

    await expect(page.getByText("Thanks! Your message is on its way.")).toBeVisible();
    await expect(page.getByRole("textbox", { name: "Message" })).toHaveValue("");
  });
});
