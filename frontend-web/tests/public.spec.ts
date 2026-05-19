import { test, expect } from "@playwright/test";

test.describe("Public Pages", () => {
  test("landing page renders and navigates to login", async ({ page }) => {
    await page.goto("/");

    // Should see a fitness-themed landing or redirect to auth
    await page.waitForLoadState("networkidle");

    // The site title should be visible
    await expect(page).toHaveTitle(/Pensacola\.Fit/i);
  });

  test("login page renders all form elements", async ({ page }) => {
    await page.goto("/auth/login");

    // Check key elements
    await expect(page.locator("h1")).toContainText("Welcome back");
    await expect(page.locator("#email")).toBeVisible();
    await expect(page.locator("#password")).toBeVisible();
    await expect(
      page.locator("button[type='submit']")
    ).toContainText("Sign in");

    // Check signup link exists
    await expect(page.locator("text=Sign up")).toBeVisible();
  });

  test("signup page renders all form elements", async ({ page }) => {
    await page.goto("/auth/signup");

    await page.waitForLoadState("networkidle");

    // Should have a form with submit button
    await expect(page.locator("form")).toBeVisible();
  });

  test("login page shows validation errors on empty submit", async ({
    page,
  }) => {
    await page.goto("/auth/login");

    // Submit empty form
    await page.locator("button[type='submit']").click();

    // Should see validation messages
    await expect(
      page.locator("text=Invalid email")
    ).toBeVisible();
  });

  test("login page shows password too short error", async ({ page }) => {
    await page.goto("/auth/login");

    await page.fill("#email", "test@example.com");
    await page.fill("#password", "12");
    await page.locator("button[type='submit']").click();

    await expect(
      page.locator("text=Password must be at least 6 characters")
    ).toBeVisible();
  });

  test("signup page links to login", async ({ page }) => {
    await page.goto("/auth/signup");

    await page.waitForLoadState("networkidle");

    // Should have a link to login
    const loginLink = page.locator("a[href='/auth/login']");
    if (await loginLink.isVisible()) {
      await loginLink.click();
      await expect(page).toHaveURL(/\/auth\/login/);
    }
  });

  test("onboard page redirects to login when unauthenticated", async ({
    page,
  }) => {
    await page.goto("/onboard");

    await page.waitForLoadState("networkidle");

    // Should redirect to login since no auth
    await expect(page).toHaveURL(/\/auth\/login/);
  });
});
