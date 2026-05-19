import { test, expect } from "@playwright/test";

test.describe("Dashboard Auth Protection", () => {
  const protectedRoutes = [
    "/dashboard",
    "/dashboard/clients",
    "/dashboard/ai-builder",
    "/dashboard/programs",
    "/dashboard/nutrition",
    "/dashboard/calendar",
    "/dashboard/messages",
    "/dashboard/analytics",
    "/dashboard/settings",
    "/dashboard/settings/branding",
    "/dashboard/settings/gym",
    "/dashboard/settings/profile",
    "/dashboard/settings/billing",
  ];

  for (const route of protectedRoutes) {
    test(`${route} redirects to login when unauthenticated`, async ({
      page,
    }) => {
      await page.goto(route);

      // Dashboard layout checks token and redirects to /auth/login
      await page.waitForLoadState("networkidle");
      await expect(page).toHaveURL(/\/auth\/login/, { timeout: 5000 });
    });
  }
});

test.describe("Dashboard Layout Behavior", () => {
  test("login page is centered and responsive", async ({ page }) => {
    await page.goto("/auth/login");
    await page.setViewportSize({ width: 1440, height: 900 });

    // Form should be nicely centered
    const form = page.locator("form");
    await expect(form).toBeVisible();

    // Check the card has proper styling
    const card = form.locator("..");
    const box = await card.boundingBox();
    expect(box).not.toBeNull();
    if (box) {
      // Card should be centered horizontally
      expect(box.x).toBeGreaterThan(100);
    }
  });

  test("login page is mobile responsive at 375px", async ({ page }) => {
    await page.goto("/auth/login");
    await page.setViewportSize({ width: 375, height: 812 });

    const form = page.locator("form");
    await expect(form).toBeVisible();

    // The "Welcome back" heading should be visible
    await expect(page.locator("h1")).toContainText("Welcome back");
  });

  test("login page at tablet width 768px", async ({ page }) => {
    await page.goto("/auth/login");
    await page.setViewportSize({ width: 768, height: 1024 });

    const form = page.locator("form");
    await expect(form).toBeVisible();
  });
});

test.describe("Login Form Interaction", () => {
  test("email input accepts typing", async ({ page }) => {
    await page.goto("/auth/login");

    const emailInput = page.locator("#email");
    await emailInput.fill("coach@example.com");
    await expect(emailInput).toHaveValue("coach@example.com");
  });

  test("password input masks text", async ({ page }) => {
    await page.goto("/auth/login");

    const passwordInput = page.locator("#password");
    await passwordInput.fill("secret123");
    await expect(passwordInput).toHaveAttribute("type", "password");
  });

  test("submit button shows loading state", async ({ page }) => {
    await page.goto("/auth/login");

    await page.fill("#email", "coach@test.com");
    await page.fill("#password", "wrongpass");

    // Click submit - button should change state
    const button = page.locator("button[type='submit']");
    await button.click();

    // Button becomes disabled while processing
    await expect(button).toBeDisabled();
  });

  test("error message renders with correct styling", async ({ page }) => {
    await page.goto("/auth/login");

    await page.fill("#email", "test@test.com");
    await page.fill("#password", "wrongpassword");

    // Mock a failed Firebase response won't work, but we can test validation errors
    // Test the password validation with short password
    await page.fill("#password", "12");
    await page.locator("button[type='submit']").click();

    // Error message should have red styling
    const error = page.locator("text=Password must be at least 6 characters");
    await expect(error).toHaveCSS("color", "rgb(220, 38, 38)");
  });
});
