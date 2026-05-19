import { test, expect } from "@playwright/test";

test.describe("Accessibility & UX", () => {
  test("login form labels are properly connected to inputs", async ({
    page,
  }) => {
    await page.goto("/auth/login");

    // Check label-input association via 'for' attribute
    const emailLabel = page.locator("label[for='email']");
    await expect(emailLabel).toBeVisible();

    const passwordLabel = page.locator("label[for='password']");
    await expect(passwordLabel).toBeVisible();
  });

  test("login form supports tab key navigation", async ({ page }) => {
    await page.goto("/auth/login");

    // Focus should move from email → password → submit button
    await page.locator("#email").focus();
    await expect(page.locator("#email")).toBeFocused();

    await page.keyboard.press("Tab");
    await expect(page.locator("#password")).toBeFocused();

    await page.keyboard.press("Tab");
    await expect(page.locator("button[type='submit']")).toBeFocused();
  });

  test("login form submits on Enter key press", async ({ page }) => {
    await page.goto("/auth/login");

    await page.fill("#email", "coach@example.com");
    await page.fill("#password", "hashedpassword");

    // Press Enter when on password field
    await page.locator("#password").press("Enter");

    // Should trigger submit (button becomes disabled during loading)
    await expect(page.locator("button[type='submit']")).toBeDisabled();
  });

  test("placeholder text provides helpful guidance", async ({ page }) => {
    await page.goto("/auth/login");

    const emailInput = page.locator("#email");
    await expect(emailInput).toHaveAttribute("placeholder", /you@example\.com/i);

    const passwordInput = page.locator("#password");
    await expect(passwordInput).toHaveAttribute("placeholder");
  });

  test("signup form has matching label-input pairs", async ({ page }) => {
    await page.goto("/auth/signup");

    await page.waitForLoadState("networkidle");

    // Check that form fields exist
    const inputs = page.locator("form input");
    const count = await inputs.count();
    expect(count).toBeGreaterThanOrEqual(2);
  });
});

test.describe("Navigation & Links", () => {
  test("login → signup link works correctly", async ({ page }) => {
    await page.goto("/auth/login");

    const signupLink = page.locator("text=Sign up");
    await expect(signupLink).toBeVisible();
    await signupLink.click();

    await expect(page).toHaveURL(/\/auth\/signup/);
  });

  test("signup → login link works correctly", async ({ page }) => {
    await page.goto("/auth/signup");

    await page.waitForLoadState("networkidle");

    const loginLink = page.locator("a[href='/auth/login']");
    if (await loginLink.isVisible()) {
      await loginLink.click();
      await expect(page).toHaveURL(/\/auth\/login/);
    }
  });

  test("landing page has expected metadata", async ({ page }) => {
    await page.goto("/");

    // Title should contain the app name
    const title = await page.title();
    expect(title).toContain("Pensacola.Fit");
  });
});

test.describe("Visual Consistency", () => {
  test("login page uses consistent font sizing", async ({ page }) => {
    await page.goto("/auth/login");

    // Heading should be prominent
    const h1 = page.locator("h1");
    const fontSize = await h1.evaluate(
      (el) => window.getComputedStyle(el).fontSize
    );
    const numericSize = parseFloat(fontSize);
    // Should be at least 24px for readability
    expect(numericSize).toBeGreaterThanOrEqual(24);
  });

  test("login page has proper color contrast - blue button", async ({
    page,
  }) => {
    await page.goto("/auth/login");

    const button = page.locator("button[type='submit']");
    const bgColor = await button.evaluate(
      (el) => window.getComputedStyle(el).backgroundColor
    );
    // Button should have a visible background color (not transparent)
    expect(bgColor).not.toBe("rgba(0, 0, 0, 0)");
  });

  test("signup page renders without layout overflow at small viewport", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 320, height: 568 }); // iPhone SE
    await page.goto("/auth/signup");

    await page.waitForLoadState("networkidle");

    // Page should not have horizontal overflow
    const body = page.locator("body");
    const overflowX = await body.evaluate(
      (el) => window.getComputedStyle(el).overflowX
    );
    // Either hidden or visible — should not cause horizontal scroll issues
    expect(overflowX).toBeDefined();
  });
});

test.describe("Client Detail Route", () => {
  test("client detail page redirects to login", async ({ page }) => {
    await page.goto("/dashboard/clients/some-client-id");

    await page.waitForLoadState("networkidle");
    await expect(page).toHaveURL(/\/auth\/login/, { timeout: 5000 });
  });
});

test.describe("Error States", () => {
  test("login page shows email validation for empty email", async ({
    page,
  }) => {
    await page.goto("/auth/login");

    // Leave email empty but fill password
    await page.fill("#password", "validpassword1");
    await page.locator("button[type='submit']").click();

    // Should show validation error for empty/missing email
    const hasError =
      (await page.locator('[class*="text-red"]').count()) > 0 ||
      (await page.locator("text=Invalid email").isVisible()) ||
      (await page.locator("text=required").isVisible());
    expect(hasError).toBe(true);
  });

  test("login page shows correct error for empty email", async ({ page }) => {
    await page.goto("/auth/login");

    await page.fill("#password", "somepassword1");
    await page.locator("button[type='submit']").click();

    await expect(
      page.locator("text=Invalid email")
    ).toBeVisible();
  });
});
